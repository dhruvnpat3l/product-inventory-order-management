from decimal import Decimal
from rest_framework import status
from rest_framework.test import APITestCase

from accounts.models import User
from inventory.models import Category, Product
from .models import Order


class OrderAndDashboardTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username='admin_ord',
            email='admin_ord@example.com',
            password='AdminPassword123!',
            role=User.Role.ADMIN,
        )
        self.customer1 = User.objects.create_user(
            username='cust_one',
            email='cust1@example.com',
            password='CustPassword123!',
            role=User.Role.CUSTOMER,
        )
        self.customer2 = User.objects.create_user(
            username='cust_two',
            email='cust2@example.com',
            password='CustPassword123!',
            role=User.Role.CUSTOMER,
        )
        self.category = Category.objects.create(name='Hardware')
        self.mouse = Product.objects.create(
            name='Wireless Mouse',
            category=self.category,
            price=Decimal('1500.00'),
            stock=5,
            low_stock_threshold=2,
        )
        self.keyboard = Product.objects.create(
            name='Keyboard',
            category=self.category,
            price=Decimal('3000.00'),
            stock=2,
            low_stock_threshold=2,
        )
        self.sold_out = Product.objects.create(
            name='Sold Out GPU',
            category=self.category,
            price=Decimal('50000.00'),
            stock=0,
            low_stock_threshold=1,
        )

    def test_place_order_deducts_stock_and_calculates_total(self):
        self.client.force_authenticate(user=self.customer1)

        res = self.client.post(
            '/api/orders/',
            {
                'items': [
                    {'product_id': self.mouse.id, 'quantity': 2},
                    {'product_id': self.keyboard.id, 'quantity': 1},
                ]
            },
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Decimal(res.data['total_price']), Decimal('6000.00'))

        self.mouse.refresh_from_db()
        self.keyboard.refresh_from_db()
        self.assertEqual(self.mouse.stock, 3)
        self.assertEqual(self.keyboard.stock, 1)

    def test_zero_stock_and_oversell_roll_back_atomically(self):
        self.client.force_authenticate(user=self.customer1)

        # Out-of-stock product rejected
        res_zero = self.client.post(
            '/api/orders/',
            {'items': [{'product_id': self.sold_out.id, 'quantity': 1}]},
            format='json',
        )
        self.assertEqual(res_zero.status_code, status.HTTP_400_BAD_REQUEST)

        # Multi-item order where item 2 exceeds stock -> item 1 stock MUST NOT change
        res_over = self.client.post(
            '/api/orders/',
            {
                'items': [
                    {'product_id': self.mouse.id, 'quantity': 2},
                    {'product_id': self.keyboard.id, 'quantity': 5},  # only 2 left
                ]
            },
            format='json',
        )
        self.assertEqual(res_over.status_code, status.HTTP_400_BAD_REQUEST)
        self.mouse.refresh_from_db()
        self.assertEqual(self.mouse.stock, 5)
        self.assertEqual(Order.objects.count(), 0)

        # Duplicate product_id bypass attempt (3 + 3 = 6 > 5 stock) rejected
        res_dup = self.client.post(
            '/api/orders/',
            {
                'items': [
                    {'product_id': self.mouse.id, 'quantity': 3},
                    {'product_id': self.mouse.id, 'quantity': 3},
                ]
            },
            format='json',
        )
        self.assertEqual(res_dup.status_code, status.HTTP_400_BAD_REQUEST)
        self.mouse.refresh_from_db()
        self.assertEqual(self.mouse.stock, 5)

    def test_cancel_order_restores_stock_and_enforces_ownership(self):
        self.client.force_authenticate(user=self.customer1)
        create_res = self.client.post(
            '/api/orders/',
            {'items': [{'product_id': self.mouse.id, 'quantity': 3}]},
            format='json',
        )
        order_id = create_res.data['id']
        self.mouse.refresh_from_db()
        self.assertEqual(self.mouse.stock, 2)

        # Customer 2 cannot view or cancel Customer 1's order
        self.client.force_authenticate(user=self.customer2)
        self.assertEqual(
            self.client.post(f'/api/orders/{order_id}/cancel/').status_code,
            status.HTTP_404_NOT_FOUND,
        )

        # Customer 1 cancels -> stock restored to 5
        self.client.force_authenticate(user=self.customer1)
        cancel_res = self.client.post(f'/api/orders/{order_id}/cancel/')
        self.assertEqual(cancel_res.status_code, status.HTTP_200_OK)
        self.assertEqual(cancel_res.data['status'], Order.Status.CANCELLED)
        self.mouse.refresh_from_db()
        self.assertEqual(self.mouse.stock, 5)

        # Cancelling again fails cleanly without double-restoring stock
        cancel_again = self.client.post(f'/api/orders/{order_id}/cancel/')
        self.assertEqual(cancel_again.status_code, status.HTTP_400_BAD_REQUEST)
        self.mouse.refresh_from_db()
        self.assertEqual(self.mouse.stock, 5)

    def test_admin_status_updates_and_dashboards(self):
        # Customer 1 places 2 orders, cancels 1
        self.client.force_authenticate(user=self.customer1)
        o1 = self.client.post(
            '/api/orders/',
            {'items': [{'product_id': self.mouse.id, 'quantity': 2}]},
            format='json',
        ).data['id']
        o2 = self.client.post(
            '/api/orders/',
            {'items': [{'product_id': self.keyboard.id, 'quantity': 1}]},
            format='json',
        ).data['id']
        self.client.post(f'/api/orders/{o2}/cancel/')

        # Customer dashboard
        cust_dash = self.client.get('/api/customer/dashboard/')
        self.assertEqual(cust_dash.status_code, status.HTTP_200_OK)
        self.assertEqual(cust_dash.data['total_orders'], 2)
        self.assertEqual(len(cust_dash.data['recent_orders']), 2)

        # Admin advances order 1 status; cannot cancel via /status/
        self.client.force_authenticate(user=self.admin)
        bad_cancel = self.client.patch(
            f'/api/orders/{o1}/status/', {'status': Order.Status.CANCELLED}, format='json'
        )
        self.assertEqual(bad_cancel.status_code, status.HTTP_400_BAD_REQUEST)

        deliver = self.client.patch(
            f'/api/orders/{o1}/status/', {'status': Order.Status.DELIVERED}, format='json'
        )
        self.assertEqual(deliver.status_code, status.HTTP_200_OK)
        self.assertEqual(deliver.data['status'], Order.Status.DELIVERED)

        # Admin dashboard revenue excludes cancelled order o2 (only 2 * 1500 = 3000)
        admin_dash = self.client.get('/api/admin/dashboard/')
        self.assertEqual(admin_dash.status_code, status.HTTP_200_OK)
        self.assertEqual(admin_dash.data['total_products'], 3)
        self.assertEqual(admin_dash.data['low_stock_count'], 1)     # keyboard (stock=2 <= 2)
        self.assertEqual(admin_dash.data['out_of_stock_count'], 1)  # sold_out (stock=0)
        self.assertEqual(admin_dash.data['total_orders'], 2)
        self.assertEqual(Decimal(admin_dash.data['revenue']), Decimal('3000.00'))
