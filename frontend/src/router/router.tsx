import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import ProtectedRoute from '../components/ProtectedRoute';
import AdminLayout from '../components/AdminLayout';
import CustomerLayout from '../components/CustomerLayout';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import AdminDashboardPage from '../pages/admin/dashboard/AdminDashboardPage';
import AdminProductsPage from '../pages/admin/products/AdminProductsPage';
import AdminCategoriesPage from '../pages/admin/categories/AdminCategoriesPage';
import AdminOrdersPage from '../pages/admin/orders/AdminOrdersPage';
import AdminUsersPage from '../pages/admin/users/AdminUsersPage';
import CustomerDashboardPage from '../pages/customer/dashboard/CustomerDashboardPage';
import CustomerProductsPage from '../pages/customer/products/CustomerProductsPage';
import CustomerOrdersPage from '../pages/customer/orders/CustomerOrdersPage';
import { ROUTES } from './routes';

export { ROUTES };

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to={ROUTES.LOGIN} replace />;
  return (
    <Navigate
      to={user.role === 'ADMIN' ? ROUTES.ADMIN_DASHBOARD : ROUTES.CUSTOMER_DASHBOARD}
      replace
    />
  );
}

function GuestOnlyRoute() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) {
    return (
      <Navigate
        to={user.role === 'ADMIN' ? ROUTES.ADMIN_DASHBOARD : ROUTES.CUSTOMER_DASHBOARD}
        replace
      />
    );
  }
  return <Outlet />;
}

function CustomerShell() {
  return (
    <CartProvider>
      <CustomerLayout />
    </CartProvider>
  );
}

export const router = createBrowserRouter([
  {
    path: ROUTES.HOME,
    element: <HomeRedirect />,
  },
  {
    element: <GuestOnlyRoute />,
    children: [
      { path: ROUTES.LOGIN, element: <LoginPage /> },
      { path: ROUTES.REGISTER, element: <RegisterPage /> },
    ],
  },
  {
    element: <ProtectedRoute allowedRoles={['ADMIN']} />,
    children: [
      {
        path: ROUTES.ADMIN,
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to={ROUTES.ADMIN_DASHBOARD} replace /> },
          { path: 'dashboard', element: <AdminDashboardPage /> },
          { path: 'products', element: <AdminProductsPage /> },
          { path: 'categories', element: <AdminCategoriesPage /> },
          { path: 'orders', element: <AdminOrdersPage /> },
          { path: 'users', element: <AdminUsersPage /> },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute allowedRoles={['CUSTOMER']} />,
    children: [
      {
        path: ROUTES.CUSTOMER,
        element: <CustomerShell />,
        children: [
          { index: true, element: <Navigate to={ROUTES.CUSTOMER_DASHBOARD} replace /> },
          { path: 'dashboard', element: <CustomerDashboardPage /> },
          { path: 'products', element: <CustomerProductsPage /> },
          { path: 'orders', element: <CustomerOrdersPage /> },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <Navigate to={ROUTES.HOME} replace />,
  },
]);
