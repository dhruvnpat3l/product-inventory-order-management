import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, ShoppingBag, XCircle } from 'lucide-react';
import { useCancelOrder, useOrders } from '../../../hooks/orders';
import Pagination from '../../../components/Pagination';
import { OrderStatusBadge } from '../../../components/StatusBadge';
import { ROUTES } from '../../../router/routes';
import type { Order, OrderStatus } from '../../../types';

const ALL_STATUSES: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
];

export default function CustomerOrdersPage() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);

  const { data, isLoading } = useOrders({
    page,
    status: statusFilter,
  });

  const cancelMutation = useCancelOrder(() => setCancelTarget(null));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Order History</h1>
          <p className="text-sm text-gray-500">Track status or cancel pending orders</p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="self-start sm:self-auto border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Statuses</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-gray-500">Loading your orders...</div>
        ) : !data?.results.length ? (
          <div className="p-12 text-center">
            <p className="text-sm text-gray-500 mb-4">No orders found.</p>
            <Link
              to={ROUTES.CUSTOMER_PRODUCTS}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <ShoppingBag className="w-4 h-4" />
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500 border-b border-gray-200">
                <tr>
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-5 py-3 font-medium">Items</th>
                  <th className="px-5 py-3 font-medium">Total Price</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Placed On</th>
                  <th className="px-5 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.results.map((order) => {
                  const isExpanded = expandedId === order.id;
                  const canCancel = order.status === 'PENDING' || order.status === 'CONFIRMED';

                  return (
                    <Fragment key={order.id}>
                      <tr className="hover:bg-gray-50">
                        <td className="px-5 py-3.5 font-semibold text-gray-900">
                          <button
                            type="button"
                            onClick={() => setExpandedId(isExpanded ? null : order.id)}
                            className="inline-flex items-center gap-1.5 hover:text-indigo-600 cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                            #{order.id}
                          </button>
                        </td>
                        <td className="px-5 py-3.5 text-gray-600">
                          {order.items.reduce((sum, i) => sum + i.quantity, 0)} unit(s)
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
                          {new Date(order.created_at).toLocaleString()}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          {canCancel ? (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(order)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Cancel Order
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-gray-50/70">
                          <td colSpan={6} className="px-6 py-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                              Order #{order.id} Items
                            </p>
                            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                              <table className="w-full text-xs text-left">
                                <thead className="bg-gray-50 text-gray-500 border-b border-gray-200">
                                  <tr>
                                    <th className="px-4 py-2 font-medium">Product</th>
                                    <th className="px-4 py-2 font-medium">Unit Price</th>
                                    <th className="px-4 py-2 font-medium">Quantity</th>
                                    <th className="px-4 py-2 font-medium text-right">Subtotal</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                  {order.items.map((item) => (
                                    <tr key={item.id}>
                                      <td className="px-4 py-2 font-medium text-gray-800">
                                        {item.product_name}
                                      </td>
                                      <td className="px-4 py-2 text-gray-600">
                                        ₹{Number(item.unit_price).toFixed(2)}
                                      </td>
                                      <td className="px-4 py-2 text-gray-600">{item.quantity}</td>
                                      <td className="px-4 py-2 text-right font-medium text-gray-900">
                                        ₹{Number(item.subtotal).toFixed(2)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {data && (
          <Pagination
            page={page}
            count={data.count}
            hasNext={Boolean(data.next)}
            hasPrevious={Boolean(data.previous)}
            onPageChange={setPage}
          />
        )}
      </div>

      {/* Cancel Order Confirmation */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl border border-gray-200 w-full max-w-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900">
              Cancel Order #{cancelTarget.id}?
            </h3>
            <p className="text-sm text-gray-600 mt-2">
              Are you sure you want to cancel this order? All item stock will be restored
              automatically.
            </p>
            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer"
              >
                Keep Order
              </button>
              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate(cancelTarget.id)}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {cancelMutation.isPending ? 'Cancelling...' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
