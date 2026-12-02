from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import User


class AuthAndRoleTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_user(
            username='adminuser',
            email='admin@example.com',
            password='AdminPassword123!',
            role=User.Role.ADMIN,
        )
        self.customer = User.objects.create_user(
            username='customeruser',
            email='customer@example.com',
            password='CustomerPassword123!',
            role=User.Role.CUSTOMER,
        )

    def test_register_forces_customer_role(self):
        res = self.client.post(
            reverse('auth-register'),
            {
                'username': 'newuser',
                'email': 'new@example.com',
                'password': 'StrongPassword123!',
                'password2': 'StrongPassword123!',
                'role': 'ADMIN',  # attempt privilege escalation
            },
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['user']['role'], User.Role.CUSTOMER)
        self.assertIn('access', res.data)
        self.assertIn('refresh', res.data)

    def test_login_with_email_and_access_me(self):
        login_res = self.client.post(
            reverse('auth-login'),
            {'email': 'customer@example.com', 'password': 'CustomerPassword123!'},
            format='json',
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        token = login_res.data['access']

        # Unauthenticated fails
        unauth_res = self.client.get(reverse('auth-me'))
        self.assertEqual(unauth_res.status_code, status.HTTP_401_UNAUTHORIZED)

        # Authenticated succeeds
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        me_res = self.client.get(reverse('auth-me'))
        self.assertEqual(me_res.status_code, status.HTTP_200_OK)
        self.assertEqual(me_res.data['email'], 'customer@example.com')

    def test_admin_can_promote_user_but_customer_cannot(self):
        role_url = reverse('user-role-update', args=[self.customer.id])

        # Customer forbidden
        self.client.force_authenticate(user=self.customer)
        res_forbidden = self.client.patch(role_url, {'role': User.Role.ADMIN}, format='json')
        self.assertEqual(res_forbidden.status_code, status.HTTP_403_FORBIDDEN)

        # Admin can promote customer
        self.client.force_authenticate(user=self.admin)
        res_ok = self.client.patch(role_url, {'role': User.Role.ADMIN}, format='json')
        self.assertEqual(res_ok.status_code, status.HTTP_200_OK)
        self.customer.refresh_from_db()
        self.assertEqual(self.customer.role, User.Role.ADMIN)

        # Admin cannot demote self
        self_url = reverse('user-role-update', args=[self.admin.id])
        res_self = self.client.patch(self_url, {'role': User.Role.CUSTOMER}, format='json')
        self.assertEqual(res_self.status_code, status.HTTP_400_BAD_REQUEST)
