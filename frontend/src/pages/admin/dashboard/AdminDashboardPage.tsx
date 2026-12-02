import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  IndianRupee,
  Package,
  RefreshCw,
  ShoppingCart,
} from 'lucide-react';
import { useAdminDashboard } from '../../../hooks/dashboard';
import { StockStatusBadge } from '../../../components/StatusBadge';
import StockModal from '../../../components/StockModal';
import type { Product } from '../../../types';

export default function AdminDashboardPage() {
  const [restockTarget, setRestockTarget] = useState<Product | null>(null);

  const { data, isLoading, isError, refetch, isFetching } = useAdminDashboard();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 bg-gray-200 rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-xl border border-gray-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-red-700">
        Failed to load dashboard metrics.{' '}
        <button onClick={() => refetch()} className="underline font-medium cursor-pointer">
          Retry
        </button>
      </div>
    );
  }

  const formattedRevenue = Number(data.revenue).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const kpiCards = [
    {
      label: 'Total Products',
      value: data.total_products,
      sub: 'Active items in catalog',
      icon: Package,
      accent: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Low Stock Alerts',
      value: data.low_stock_count + data.out_of_stock_count,
      sub: `${data.low_stock_count} low · ${data.out_of_stock_count} out of stock`,
      icon: AlertTriangle,
      accent: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Total Orders',
      value: data.total_orders,
      sub: 'All customer orders',
      icon: ShoppingCart,
      accent: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Total Revenue',
      value: `₹${formattedRevenue}`,
      sub: 'Excludes cancelled orders',
      icon: IndianRupee,
      accent: 'bg-emerald-50 text-emerald-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-sm text-gray-500">Inventory health, orders, and revenue overview</p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 text-sm font-medium bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map(({ label, value, sub, icon: Icon, accent }) => (
          <div
            key={label}
            className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs flex items-start justify-between"
          >
            <div>
              <p className="text-sm font-medium text-gray-500">{label}</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
              <p className="text-xs text-gray-500 mt-1">{sub}</p>
            </div>
            <div className={`p-2.5 rounded-lg ${accent}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Low Stock Products Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <div>
            <h2 className="text-base font-semibold text-gray-900">
              Low &amp; Out-of-Stock Products
            </h2>
            <p className="text-xs text-gray-500">
              Products at or below their low stock threshold
            </p>
          </div>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Manage all
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {data.low_stock_products.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            All products are well stocked!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500 border-b border-gray-200">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium">Stock</th>
                  <th className="px-5 py-3 font-medium">Threshold</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.low_stock_products.map((product) => (
                  <tr key={product.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3.5 font-medium text-gray-900">
                      <div className="flex items-center gap-3">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-9 h-9 rounded-lg object-cover border border-gray-200"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-lg bg-gray-100 flex items-center justify-center text-gray-400">
                            <Package className="w-4 h-4" />
                          </div>
                        )}
                        <span>{product.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">{product.category_name}</td>
                    <td className="px-5 py-3.5 font-semibold text-gray-900">{product.stock}</td>
                    <td className="px-5 py-3.5 text-gray-600">{product.low_stock_threshold}</td>
                    <td className="px-5 py-3.5">
                      <StockStatusBadge
                        isOutOfStock={product.is_out_of_stock}
                        isLowStock={product.is_low_stock}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setRestockTarget(product)}
                        className="px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg cursor-pointer"
                      >
                        Restock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <StockModal product={restockTarget} onClose={() => setRestockTarget(null)} />
    </div>
  );
}
