from decimal import Decimal
from django.db import transaction
from rest_framework import serializers

from inventory.models import Product
from inventory.serializers import ProductSerializer
from .models import Order, OrderItem


ALLOWED_STATUS_TRANSITIONS = {
    Order.Status.PENDING: {Order.Status.CONFIRMED, Order.Status.SHIPPED, Order.Status.DELIVERED},
    Order.Status.CONFIRMED: {Order.Status.SHIPPED, Order.Status.DELIVERED},
    Order.Status.SHIPPED: {Order.Status.DELIVERED},
    Order.Status.DELIVERED: set(),
    Order.Status.CANCELLED: set(),
}


class OrderItemReadSerializer(serializers.ModelSerializer):
    subtotal = serializers.SerializerMethodField()

    class Meta:
        model = OrderItem
        fields = ('id', 'product', 'product_name', 'quantity', 'unit_price', 'subtotal')

    def get_subtotal(self, obj) -> Decimal:
        return obj.unit_price * obj.quantity


class OrderReadSerializer(serializers.ModelSerializer):
    items = OrderItemReadSerializer(many=True, read_only=True)
    customer_username = serializers.CharField(source='customer.username', read_only=True)
    customer_email = serializers.CharField(source='customer.email', read_only=True)

    class Meta:
        model = Order
        fields = (
            'id',
            'customer',
            'customer_username',
            'customer_email',
            'status',
            'total_price',
            'items',
            'created_at',
            'updated_at',
        )


class OrderItemInputSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1)


class OrderCreateSerializer(serializers.Serializer):
    items = OrderItemInputSerializer(many=True, allow_empty=False)

    def create(self, validated_data):
        user = self.context['request'].user

        # Merge duplicate product_ids in the same payload
        requested = {}
        for item in validated_data['items']:
            pid = item['product_id']
            requested[pid] = requested.get(pid, 0) + item['quantity']

        with transaction.atomic():
            # Lock product rows in deterministic ID order to prevent overselling & deadlocks
            products = {
                p.id: p
                for p in Product.objects.select_for_update()
                .filter(id__in=requested.keys(), is_active=True)
                .order_by('id')
            }

            total_price = Decimal('0.00')
            products_to_update = []
            items_to_create = []

            # Validate every item before creating any Order row
            for pid, qty in requested.items():
                product = products.get(pid)
                if not product:
                    raise serializers.ValidationError(
                        {'items': f'Product with id {pid} was not found or is inactive.'}
                    )
                if product.stock == 0:
                    raise serializers.ValidationError(
                        {'items': f'"{product.name}" is out of stock and cannot be ordered.'}
                    )
                if qty > product.stock:
                    raise serializers.ValidationError(
                        {'items': f'Only {product.stock} unit(s) available for "{product.name}".'}
                    )

                product.stock -= qty
                products_to_update.append(product)
                total_price += product.price * qty
                items_to_create.append((product, qty))

            Product.objects.bulk_update(products_to_update, ['stock'])
            order = Order.objects.create(customer=user, total_price=total_price)
            OrderItem.objects.bulk_create([
                OrderItem(
                    order=order,
                    product=product,
                    product_name=product.name,
                    quantity=qty,
                    unit_price=product.price,
                )
                for product, qty in items_to_create
            ])
            return order


class OrderStatusUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Order
        fields = ('id', 'status')
        read_only_fields = ('id',)

    def validate_status(self, value):
        current = self.instance.status
        if value == Order.Status.CANCELLED:
            raise serializers.ValidationError(
                'Use the /cancel/ endpoint to cancel an order so stock is restored automatically.'
            )
        if value not in ALLOWED_STATUS_TRANSITIONS.get(current, set()):
            raise serializers.ValidationError(
                f'Cannot change order status from {current} to {value}.'
            )
        return value


class AdminDashboardSerializer(serializers.Serializer):
    total_products = serializers.IntegerField()
    low_stock_count = serializers.IntegerField()
    out_of_stock_count = serializers.IntegerField()
    low_stock_products = ProductSerializer(many=True)
    total_orders = serializers.IntegerField()
    revenue = serializers.DecimalField(max_digits=12, decimal_places=2)


class CustomerDashboardSerializer(serializers.Serializer):
    total_orders = serializers.IntegerField()
    recent_orders = OrderReadSerializer(many=True)