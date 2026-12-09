import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Search, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { api, getErrorMessage } from '../../services/api';
import { AdminOrderSummary, Order, OrderStatus, Pagination } from '../../types';
import { formatCurrency, formatDate, getOrderStatusBadge } from '../../utils/format';

const STATUS_OPTIONS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export const AdminOrdersPage: React.FC = () => {
  const { showToast } = useToast();

  const [orders, setOrders] = useState<AdminOrderSummary[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
        status: statusFilter,
        search,
      });
      const res = await api.get<{
        success: boolean;
        data: AdminOrderSummary[];
        pagination: Pagination;
      }>(`/admin/orders?${params.toString()}`);
      setOrders(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to load orders'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search, showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (orderId: number, nextStatus: OrderStatus) => {
    setUpdatingId(orderId);
    try {
      await api.put(`/orders/${orderId}/status`, { status: nextStatus });
      showToast(`Order #${orderId} updated to ${nextStatus}.`, 'success');
      await loadOrders();
      if (selectedOrder?.id === orderId) {
        const detailRes = await api.get<{ success: boolean; data: Order }>(`/orders/${orderId}`);
        setSelectedOrder(detailRes.data.data);
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to update order status'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const openOrderDetail = async (orderId: number) => {
    try {
      const res = await api.get<{ success: boolean; data: Order }>(`/orders/${orderId}`);
      setSelectedOrder(res.data.data);
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to load order details'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#4B3049] m-0">Order Management</h2>
        <p className="text-sm text-[#795376] m-0 mt-1">
          Fulfill customer orders, update shipping statuses, and verify COD collections.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 items-center justify-between bg-white border border-[#E4D3DF] rounded-2xl p-4">
        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#795376]" />
          <input
            type="text"
            placeholder="Search by order ID, customer name, or email..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="w-full border-0 outline-none text-sm text-[#4B3049]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['All', ...STATUS_OPTIONS].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setPage(1);
                setStatusFilter(st);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer transition ${
                statusFilter === st
                  ? 'bg-[#4B3049] text-white border-[#4B3049]'
                  : 'bg-[#fbf9ff] text-[#4B3049] border-[#E4D3DF] hover:bg-[#F4EDF2]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-[#E4D3DF] rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-8 h-8 border-4 border-[#E4D3DF] border-t-[#4B3049] rounded-full animate-spin" />
          </div>
        ) : orders.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#795376]">
            No orders match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#fbf9ff] border-b border-[#E4D3DF] text-xs uppercase text-[#795376]">
                  <th className="py-3.5 px-4">Order</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Destination</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EDF2] text-sm">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#fbf9ff]">
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#4B3049]">#{order.id}</span>
                      <span className="block text-xs text-[#795376]">
                        {formatDate(order.created_at)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-medium text-[#4B3049]">{order.customer_name}</span>
                      <span className="block text-xs text-[#795376]">
                        {order.customer_email}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#795376]">
                      {order.shipping_city}, {order.shipping_country}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#4B3049]">
                        {formatCurrency(order.total)}
                      </span>
                      <span className="block text-xs text-[#795376]">
                        {order.payment_method} ({order.payment_status})
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={order.status}
                        disabled={
                          updatingId === order.id || order.status === 'Cancelled'
                        }
                        onChange={(e) =>
                          handleStatusChange(order.id, e.target.value as OrderStatus)
                        }
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border outline-none cursor-pointer ${getOrderStatusBadge(
                          order.status
                        )}`}
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openOrderDetail(order.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4EDF2] text-[#4B3049] hover:bg-[#B08EAD] hover:text-white text-xs font-medium border-0 cursor-pointer transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="btn_3 cursor-pointer disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-[#4B3049]">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="btn_3 cursor-pointer disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-[10050] bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-[#E4D3DF] my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#F4EDF2] mb-4">
              <div>
                <h3 className="text-xl font-bold text-[#4B3049] m-0">
                  Order #{selectedOrder.id}
                </h3>
                <p className="text-xs text-[#795376] m-0">
                  {selectedOrder.customer_name} ({selectedOrder.customer_email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="bg-transparent border-0 text-[#795376] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="bg-[#fbf9ff] rounded-xl p-4 border border-[#F4EDF2] text-sm">
                <p className="font-semibold text-[#4B3049] m-0 mb-1">Shipping Address</p>
                <p className="text-[#795376] m-0">
                  {selectedOrder.address.full_name} · {selectedOrder.address.phone}
                </p>
                <p className="text-[#795376] m-0">
                  {selectedOrder.address.address_line1}, {selectedOrder.address.city},{' '}
                  {selectedOrder.address.state} {selectedOrder.address.postal_code},{' '}
                  {selectedOrder.address.country}
                </p>
              </div>

              <div className="divide-y divide-[#F4EDF2]">
                {selectedOrder.items.map((item) => (
                  <div
                    key={item.id}
                    className="py-2.5 flex items-center justify-between text-sm"
                  >
                    <span className="text-[#4B3049]">
                      {item.product_name} × {item.quantity}
                    </span>
                    <span className="font-semibold text-[#4B3049]">
                      {formatCurrency(item.line_total)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#E4D3DF] pt-3 flex justify-between text-base font-bold text-[#4B3049]">
                <span>Total ({selectedOrder.payment_method})</span>
                <span>{formatCurrency(selectedOrder.total)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
