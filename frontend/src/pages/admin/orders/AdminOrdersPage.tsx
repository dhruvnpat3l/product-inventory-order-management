import { Fragment, useState } from 'react';
import { ChevronDown, ChevronUp, Search, XCircle } from 'lucide-react';
import {
  useCancelOrder,
  useOrders,
  useUpdateOrderStatus,
} from '../../../hooks/orders';
import { useDebounce } from '../../../hooks/useDebounce';
import Pagination from '../../../components/Pagination';
import { OrderStatusBadge } from '../../../components/StatusBadge';
import type { Order, OrderStatus } from '../../../types';

const NEXT_STATUS_OPTIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'SHIPPED', 'DELIVERED'],
  CONFIRMED: ['SHIPPED', 'DELIVERED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

const ALL_STATUSES: OrderStatus[] = [
  'PENDING',
  'CONFIRMED',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
];

export default function AdminOrdersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);

  const debouncedSearch = useDebounce(search, 350);

  const { data, isLoading } = useOrders({
    page,
    search: debouncedSearch,
    status: statusFilter,
  });

  const updateStatusMutation = useUpdateOrderStatus();
  const cancelOrderMutation = useCancelOrder(() => setCancelTarget(null));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
        <p className="text-sm text-gray-500">Track customer orders, advance status, or cancel</p>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by customer username or email..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">All Statuses</option>
          {ALL_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-gray-500">Loading orders...</div>
        ) : !data?.results.length ? (
          <div className="p-10 text-center text-sm text-gray-500">No orders found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Items</th>
                  <th className="px-4 py-3 font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.results.map((order) => {
                  const isExpanded = expandedId === order.id;
                  const nextStatuses = NEXT_STATUS_OPTIONS[order.status];
                  const canCancel = order.status === 'PENDING' || order.status === 'CONFIRMED';

                  return (
                    <Fragment key={order.id}>
                      <tr className="hover:bg-gray-50">
                        <td className="px-4 py-3.5 font-semibold text-gray-900">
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
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-gray-900">{order.customer_username}</p>
                          <p className="text-xs text-gray-500">{order.customer_email}</p>
                        </td>
                        <td className="px-4 py-3.5 text-gray-600">
                          {order.items.reduce((sum, item) => sum + item.quantity, 0)} unit(s)
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-gray-900">
                          ₹
                          {Number(order.total_price).toLocaleString('en-IN', {
                            minimumFractionDigits: 2,
                          })}
                        </td>
                        <td className="px-4 py-3.5">
                          <OrderStatusBadge status={order.status} />
                        </td>
                        <td className="px-4 py-3.5 text-gray-500 whitespace-nowrap">
                          {new Date(order.created_at).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            {nextStatuses.length > 0 && (
                              <select
                                aria-label={`Update status for order ${order.id}`}
                                value=""
                                disabled={updateStatusMutation.isPending}
                                onChange={(e) => {
                                  const next = e.target.value as OrderStatus;
                                  if (next) {
                                    updateStatusMutation.mutate({ id: order.id, status: next });
                                  }
                                }}
                                className="border border-gray-300 rounded-lg px-2.5 py-1 text-xs bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                              >
                                <option value="">Advance status...</option>
                                {nextStatuses.map((st) => (
                                  <option key={st} value={st}>
                                    Mark {st}
                                  </option>
                                ))}
                              </select>
                            )}

                            {canCancel && (
                              <button
                                type="button"
                                onClick={() => setCancelTarget(order)}
                                title="Cancel Order"
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-gray-50/70">
                          <td colSpan={7} className="px-6 py-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                              Order #{order.id} Items
                            </p>
                            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                              <table className="w-full text-xs text-left">
                                <thead className="bg-gray-50 text-gray-500 border-b border-gray-200">
                                  <tr>
                                    <th className="px-4 py-2 font-medium">Product</th>
                                    <th className="px-4 py-2 font-medium">Unit Price</th>
                                    <th className="px-4 py-2 font-medium">Qty</th>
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
            <h3 className="text-lg font-semibold text-gray-900">Cancel Order #{cancelTarget.id}</h3>
            <p className="text-sm text-gray-600 mt-2">
              This will mark the order as <strong>CANCELLED</strong> and automatically restore
              stock for all items in the order.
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
                disabled={cancelOrderMutation.isPending}
                onClick={() => cancelOrderMutation.mutate(cancelTarget.id)}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50 cursor-pointer"
              >
                {cancelOrderMutation.isPending ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
