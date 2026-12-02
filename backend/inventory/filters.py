import django_filters
from django.db.models import F, Q
from .models import Product


class ProductFilter(django_filters.FilterSet):
    min_price = django_filters.NumberFilter(field_name='price', lookup_expr='gte')
    max_price = django_filters.NumberFilter(field_name='price', lookup_expr='lte')
    in_stock = django_filters.BooleanFilter(method='filter_in_stock')
    low_stock = django_filters.BooleanFilter(method='filter_low_stock')

    class Meta:
        model = Product
        fields = ['category', 'is_active', 'min_price', 'max_price', 'in_stock', 'low_stock']

    def filter_in_stock(self, queryset, name, value):
        if value:
            return queryset.filter(stock__gt=0)
        return queryset.filter(stock=0)

    def filter_low_stock(self, queryset, name, value):
        low_stock_q = Q(stock__gt=0, stock__lte=F('low_stock_threshold'))
        if value:
            return queryset.filter(low_stock_q)
        return queryset.exclude(low_stock_q)
