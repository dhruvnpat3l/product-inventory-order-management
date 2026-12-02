from decimal import Decimal
from django.db import transaction
from django.db.models import F, Sum
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView


from accounts.models import User
from accounts.permissions import IsAdminRole, IsOrderOwnerOrAdmin
from inventory.models import Product
from inventory.serializers import ProductSerializer
from .models import Order
from .serializers import (
    AdminDashboardSerializer,
    CustomerDashboardSerializer,
    OrderCreateSerializer,
    OrderReadSerializer,
    OrderStatusUpdateSerializer,
)

class OrderViewSet(
    mixins.CreateModelMixin,
    mixins.RetrieveModelMixin,
    mixins.ListModelMixin,
    viewsets.GenericViewSet,
):
    filterset_fields = ['status']
    search_fields = ['customer__username', 'customer__email']
    ordering_fields = ['created_at', 'total_price', 'status']

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Order.objects.none()
        qs = (
            Order.objects.select_related('customer')
            .prefetch_related('items')
            .order_by('-created_at')
        )
        user = self.request.user
        if user.is_authenticated and (user.role == User.Role.ADMIN or user.is_superuser):
            return qs
        return qs.filter(customer=user)

    def get_serializer_class(self):
        if self.action == 'create':
            return OrderCreateSerializer
        if self.action == 'update_status':
            return OrderStatusUpdateSerializer
        return OrderReadSerializer

    def get_permissions(self):
        if self.action == 'update_status':
            return [IsAdminRole()]
        if self.action in ('retrieve', 'cancel'):
            return [IsOrderOwnerOrAdmin()]
        return [permissions.IsAuthenticated()]

    @extend_schema(request=OrderCreateSerializer, responses={201: OrderReadSerializer})
    def create(self, request, *args, **kwargs):
        serializer = OrderCreateSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        order = serializer.save()
        return Response(OrderReadSerializer(order).data, status=status.HTTP_201_CREATED)

    @extend_schema(request=OrderStatusUpdateSerializer, responses={200: OrderReadSerializer})
    @action(detail=True, methods=['patch'], url_path='status')
    def update_status(self, request, pk=None):
        """Admin-only: advance order status."""
        order = self.get_object()
        serializer = OrderStatusUpdateSerializer(order, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(OrderReadSerializer(order).data)

    @extend_schema(request=None, responses={200: OrderReadSerializer})
    @action(detail=True, methods=['post'], url_path='cancel')
    def cancel(self, request, pk=None):
        """Owner or Admin: cancel a PENDING/CONFIRMED order and atomically restore stock."""
        order = self.get_object() 

        with transaction.atomic():
            order = (
                Order.objects.select_for_update(of=('self',))
                .select_related('customer')
                .prefetch_related('items')
                .get(pk=order.pk)
            )

            if order.status not in (Order.Status.PENDING, Order.Status.CONFIRMED):
                return Response(
                    {'detail': f'Cannot cancel an order with status {order.status}.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            product_ids = sorted(item.product_id for item in order.items.all() if item.product_id)
            products = {
                p.id: p
                for p in Product.objects.select_for_update().filter(id__in=product_ids).order_by('id')
            }

            products_to_update = set()
            for item in order.items.all():
                if item.product_id in products:
                    product = products[item.product_id]
                    product.stock += item.quantity
                    products_to_update.add(product)

            if products_to_update:
                Product.objects.bulk_update(products_to_update, ['stock'])

            order.status = Order.Status.CANCELLED
            order.save(update_fields=['status'])

        return Response(OrderReadSerializer(order).data)

class AdminDashboardView(APIView):
    """Admin KPIs: total products, low/out-of-stock products, total orders, and revenue."""
    permission_classes = [IsAdminRole]

    @extend_schema(responses=AdminDashboardSerializer)
    def get(self, request):
        active_products = Product.objects.filter(is_active=True)
        restock_qs = (
            active_products.filter(stock__lte=F('low_stock_threshold'))
            .select_related('category')
            .order_by('stock', 'name')
        )
        revenue = (
            Order.objects.exclude(status=Order.Status.CANCELLED)
            .aggregate(total=Sum('total_price'))['total']
            or Decimal('0.00')
        )

        return Response({
            'total_products': active_products.count(),
            'low_stock_count': active_products.filter(stock__gt=0, stock__lte=F('low_stock_threshold')).count(),
            'out_of_stock_count': active_products.filter(stock=0).count(),
            'low_stock_products': ProductSerializer(restock_qs, many=True, context={'request': request}).data,
            'total_orders': Order.objects.count(),
            'revenue': revenue,
        })


class CustomerDashboardView(APIView):
    """Customer KPIs: total orders and 5 most recent orders."""
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses=CustomerDashboardSerializer)
    def get(self, request):
        customer_orders = (
            Order.objects.filter(customer=request.user)
            .select_related('customer')
            .prefetch_related('items')
            .order_by('-created_at')
        )
        return Response({
            'total_orders': customer_orders.count(),
            'recent_orders': OrderReadSerializer(customer_orders[:5], many=True).data,
        })