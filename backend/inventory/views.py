import csv
from django.db.models import Count
from django.db.models.deletion import ProtectedError
from django.http import HttpResponse
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from accounts.models import User
from accounts.permissions import IsAdminOrReadOnly, IsAdminRole
from .filters import ProductFilter
from .models import Category, Product
from .serializers import CategorySerializer, ProductSerializer, StockUpdateSerializer


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.annotate(product_count=Count('products')).order_by('name')
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    search_fields = ['name', 'description']
    ordering_fields = ['name', 'product_count', 'created_at']

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {'detail': 'Cannot delete a category that still has products assigned to it.'},
                status=status.HTTP_400_BAD_REQUEST,
            )


class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [IsAdminOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filterset_class = ProductFilter
    search_fields = ['name', 'description', 'category__name']
    ordering_fields = ['price', 'stock', 'created_at', 'name']

    def get_queryset(self):
        qs = Product.objects.select_related('category').order_by('-created_at')
        user = self.request.user
        # Customers only see active products; Admins see all
        if user.is_authenticated and (user.role == User.Role.ADMIN or user.is_superuser):
            return qs
        return qs.filter(is_active=True)

    @action(
        detail=True,
        methods=['patch'],
        url_path='stock',
        permission_classes=[IsAdminRole],
        serializer_class=StockUpdateSerializer,
    )
    def update_stock(self, request, pk=None):
        """Admin-only: quickly update a product's stock or low-stock threshold."""
        product = self.get_object()
        serializer = StockUpdateSerializer(product, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    @extend_schema(responses={(200, 'text/csv'): OpenApiTypes.BINARY})
    @action(
        detail=False,
        methods=['get'],
        url_path='export-csv',
        permission_classes=[IsAdminRole],
    )
    def export_csv(self, request):
        """export filtered products to CSV."""
        queryset = self.filter_queryset(self.get_queryset())
        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="products.csv"'

        writer = csv.writer(response)
        writer.writerow(['ID', 'Name', 'Category', 'Price', 'Stock', 'Low Stock Threshold', 'Active'])
        for p in queryset:
            writer.writerow([
                p.id,
                p.name,
                p.category.name,
                p.price,
                p.stock,
                p.low_stock_threshold,
                p.is_active,
            ])
        return response
