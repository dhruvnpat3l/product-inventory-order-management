from rest_framework import serializers
from .models import Category, Product


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ('id', 'name', 'description', 'product_count', 'created_at')
        read_only_fields = ('id', 'created_at')

    def get_product_count(self, obj) -> int:
        annotated = getattr(obj, 'product_count', None)
        if annotated is not None:
            return annotated
        return obj.products.count()


class BaseProductStockSerializer(serializers.ModelSerializer):
    """Shared stock flags and validation for ProductSerializer & StockUpdateSerializer."""
    is_low_stock = serializers.SerializerMethodField()
    is_out_of_stock = serializers.SerializerMethodField()

    def get_is_low_stock(self, obj) -> bool:
        return 0 < obj.stock <= obj.low_stock_threshold

    def get_is_out_of_stock(self, obj) -> bool:
        return obj.stock == 0

    def validate_stock(self, value):
        if value < 0:
            raise serializers.ValidationError('Stock cannot be negative.')
        return value

    def validate_low_stock_threshold(self, value):
        if value < 0:
            raise serializers.ValidationError('Low stock threshold cannot be negative.')
        return value


class ProductSerializer(BaseProductStockSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)

    class Meta:
        model = Product
        fields = (
            'id',
            'name',
            'description',
            'category',
            'category_name',
            'price',
            'stock',
            'low_stock_threshold',
            'image',
            'is_active',
            'is_low_stock',
            'is_out_of_stock',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'created_at', 'updated_at')

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError('Price must be greater than zero.')
        return value


class StockUpdateSerializer(BaseProductStockSerializer):
    class Meta:
        model = Product
        fields = ('id', 'name', 'stock', 'low_stock_threshold', 'is_low_stock', 'is_out_of_stock')
        read_only_fields = ('id', 'name')
