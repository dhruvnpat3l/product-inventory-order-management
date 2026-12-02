from decimal import Decimal
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from .models import Category, Product


class InventoryAPITests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username='admin1',
            email='admin1@example.com',
            password='AdminPassword123!',
            role=User.Role.ADMIN,
        )
        self.customer = User.objects.create_user(
            username='cust1',
            email='cust1@example.com',
            password='CustPassword123!',
            role=User.Role.CUSTOMER,
        )
        self.electronics = Category.objects.create(name='Electronics', description='Tech items')
        self.audio = Category.objects.create(name='Audio', description='Sound gear')

        self.keyboard = Product.objects.create(
            name='Mechanical Keyboard',
            category=self.electronics,
            price=Decimal('3500.00'),
            stock=10,
            low_stock_threshold=5,
        )
        self.monitor = Product.objects.create(
            name='4K Monitor',
            category=self.electronics,
            price=Decimal('25000.00'),
            stock=3,
            low_stock_threshold=5,
        )
        self.mic = Product.objects.create(
            name='Studio Mic',
            category=self.audio,
            price=Decimal('4200.00'),
            stock=0,
            low_stock_threshold=3,
        )

    def test_customer_can_browse_search_and_filter_but_cannot_mutate(self):
        self.client.force_authenticate(user=self.customer)

        # Search
        res_search = self.client.get('/api/products/?search=Keyboard')
        self.assertEqual(res_search.status_code, status.HTTP_200_OK)
        self.assertEqual(res_search.data['count'], 1)
        self.assertEqual(res_search.data['results'][0]['name'], 'Mechanical Keyboard')

        # Category filter
        res_cat = self.client.get(f'/api/products/?category={self.audio.id}')
        self.assertEqual(res_cat.data['count'], 1)
        self.assertEqual(res_cat.data['results'][0]['name'], 'Studio Mic')

        # Low stock filter excludes out-of-stock (0 < stock <= threshold)
        res_low = self.client.get('/api/products/?low_stock=true')
        self.assertEqual(res_low.data['count'], 1)
        self.assertEqual(res_low.data['results'][0]['name'], '4K Monitor')

        # Cannot create or delete
        res_create = self.client.post(
            '/api/products/',
            {'name': 'Unauthorized Item', 'category': self.audio.id, 'price': '100.00', 'stock': 5},
            format='json',
        )
        self.assertEqual(res_create.status_code, status.HTTP_403_FORBIDDEN)

        res_delete = self.client.delete(f'/api/products/{self.keyboard.id}/')
        self.assertEqual(res_delete.status_code, status.HTTP_403_FORBIDDEN)

    def test_stock_flags_are_mutually_exclusive_and_stock_endpoint_validates(self):
        self.client.force_authenticate(user=self.admin)

        # Out of stock -> is_out_of_stock=True, is_low_stock=False
        res_zero = self.client.get(f'/api/products/{self.mic.id}/')
        self.assertTrue(res_zero.data['is_out_of_stock'])
        self.assertFalse(res_zero.data['is_low_stock'])

        # Update stock returns updated flags
        res_patch = self.client.patch(
            f'/api/products/{self.mic.id}/stock/',
            {'stock': 2, 'low_stock_threshold': 3},
            format='json',
        )
        self.assertEqual(res_patch.status_code, status.HTTP_200_OK)
        self.assertFalse(res_patch.data['is_out_of_stock'])
        self.assertTrue(res_patch.data['is_low_stock'])

        # Reject negative stock & threshold
        res_bad = self.client.patch(
            f'/api/products/{self.mic.id}/stock/',
            {'stock': -1, 'low_stock_threshold': -5},
            format='json',
        )
        self.assertEqual(res_bad.status_code, status.HTTP_400_BAD_REQUEST)

    def test_category_delete_protected_when_products_exist(self):
        self.client.force_authenticate(user=self.admin)

        res = self.client.delete(f'/api/categories/{self.electronics.id}/')
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_admin_can_export_products_csv(self):
        self.client.force_authenticate(user=self.admin)

        res = self.client.get('/api/products/export-csv/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertIn('text/csv', res['Content-Type'])
        content = res.content.decode('utf-8')
        self.assertIn('Mechanical Keyboard', content)
        self.assertIn('4K Monitor', content)
