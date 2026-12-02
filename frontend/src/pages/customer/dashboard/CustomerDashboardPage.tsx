import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, ShoppingBag, ShoppingCart } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useCart } from '../../../context/CartContext';
import { useCustomerDashboard } from '../../../hooks/dashboard';
import { OrderStatusBadge } from '../../../components/StatusBadge';
import { ROUTES } from '../../../router/routes';

export default function CustomerDashboardPage() {
  const { user } = useAuth();
  const { totalItems, totalPrice, setCartOpen } = useCart();

  const { data, isLoading, isError, refetch } = useCustomerDashboard();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-24 bg-white rounded-xl border border-gray-200 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-28 bg-white rounded-xl border border-gray-200 animate-pulse" />
          <div className="h-28 bg-white rounded-xl border border-gray-200 animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-700">
        Failed to load your dashboard.{' '}
        <button onClick={() => refetch()} className="underline font-medium cursor-pointer">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.first_name || user?.username}!
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Browse available products, manage your cart, and track your orders.
          </p>
        </div>
        <Link
          to={ROUTES.CUSTOMER_PRODUCTS}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shrink-0"
        >
          <ShoppingBag className="w-4 h-4" />
          Browse Products
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">Total Orders</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{data.total_orders}</p>
            <Link
              to={ROUTES.CUSTOMER_ORDERS}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 mt-2"
            >
              View order history
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-600">
            <ClipboardList className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-gray-500">Items in Cart</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{totalItems}</p>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700 mt-2 cursor-pointer"
            >
              {totalItems > 0
                ? `Checkout · ₹${totalPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`
                : 'Open cart'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600">
            <ShoppingCart className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Recent Orders</h2>
            <p className="text-xs text-gray-500">Your 5 most recent orders</p>
          </div>
          <Link
            to={ROUTES.CUSTOMER_ORDERS}
            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            View all
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {data.recent_orders.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-gray-500 mb-3">You haven&apos;t placed any orders yet.</p>
            <Link
              to={ROUTES.CUSTOMER_PRODUCTS}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline"
            >
              Start shopping
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500 border-b border-gray-200">
                <tr>
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-5 py-3 font-medium">Items</th>
                  <th className="px-5 py-3 font-medium">Total</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.recent_orders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3.5 font-semibold text-gray-900">#{order.id}</td>
                    <td className="px-5 py-3.5 text-gray-600">
                      {order.items.map((i) => `${i.product_name} × ${i.quantity}`).join(', ')}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-gray-900">
                      ₹
                      {Number(order.total_price).toLocaleString('en-IN', {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-5 py-3.5">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-3.5 text-gray-500 whitespace-nowrap">
                      {new Date(order.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
