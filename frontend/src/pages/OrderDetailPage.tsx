import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, XCircle } from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import { api, getErrorMessage } from '../services/api';
import { Order, OrderStatus } from '../types';
import { formatCurrency, formatDate, getOrderStatusBadge } from '../utils/format';

const TRACKING_STEPS: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
];

export const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .get<{ success: boolean; data: Order }>(`/orders/${id}`)
      .then((res) => setOrder(res.data.data))
      .catch((err) => setError(getErrorMessage(err, 'Unable to load order details')))
      .finally(() => setLoading(false));
  }, [id]);

  const handleCancelOrder = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      const res = await api.put<{ success: boolean; data: Order }>(
        `/orders/${order.id}/status`,
        { status: 'Cancelled' }
      );
      setOrder(res.data.data);
      showToast('Order cancelled and inventory restored.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err, 'Unable to cancel order'), 'error');
    } finally {
      setCancelling(false);
      setConfirmCancel(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center py-24">
        <div className="w-10 h-10 border-4 border-[#E4D3DF] border-t-[#4B3049] rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <section className="py-24 text-center container">
        <p className="text-rose-600 mb-4">{error || 'Order not found.'}</p>
        <Link to="/orders" className="btn_3">
          Back to My Orders
        </Link>
      </section>
    );
  }

  const eligibleForCancel = order.status === 'Pending' || order.status === 'Confirmed';
  const activeStepIdx = TRACKING_STEPS.indexOf(order.status);

  return (
    <>
      <section className="breadcrumb_part">
        <div className="container">
          <div className="breadcrumb_iner">
            <h2>Order #{order.id}</h2>
          </div>
        </div>
      </section>

      <section className="section_padding">
        <div className="container space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              to="/orders"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#4B3049] hover:text-[#B08EAD]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to My Orders</span>
            </Link>

            <div className="flex items-center gap-3">
              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${getOrderStatusBadge(
                  order.status
                )}`}
              >
                {order.status}
              </span>
              {eligibleForCancel && (
                <button
                  type="button"
                  onClick={() => setConfirmCancel(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold border-0 cursor-pointer transition"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Cancel Order</span>
                </button>
              )}
            </div>
          </div>

          {/* Order Tracking Stepper */}
          <div className="bg-[#fbf9ff] border border-[#E4D3DF] rounded-2xl p-6 sm:p-8">
            <h3 className="text-lg font-semibold text-[#4B3049] mb-6">Order Tracking</h3>
            {order.status === 'Cancelled' ? (
              <div className="flex items-center gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
                <XCircle className="w-6 h-6 shrink-0" />
                <div>
                  <p className="font-semibold text-sm m-0 text-rose-900">
                    This order was cancelled
                  </p>
                  <p className="text-xs m-0 text-rose-700">
                    All reserved stock quantities have been returned to inventory.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                {TRACKING_STEPS.map((step, idx) => {
                  const completed = activeStepIdx >= idx;
                  const current = activeStepIdx === idx;
                  return (
                    <div
                      key={step}
                      className={`p-4 rounded-xl border transition ${
                        completed
                          ? 'bg-white border-[#B08EAD] shadow-sm'
                          : 'bg-white/50 border-[#E4D3DF] opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                            completed
                              ? 'bg-[#B08EAD] text-white'
                              : 'bg-[#F4EDF2] text-[#795376]'
                          }`}
                        >
                          {completed ? <Check className="w-4 h-4" /> : idx + 1}
                        </div>
                        <span
                          className={`text-sm font-semibold ${
                            current ? 'text-[#4B3049]' : 'text-[#795376]'
                          }`}
                        >
                          {step}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-[#E4D3DF] rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-[#4B3049] mb-4">Items Ordered</h3>
              <div className="divide-y divide-[#F4EDF2]">
                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="py-4 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={item.product_image}
                        alt={item.product_name}
                        className="w-16 h-16 rounded-lg object-cover border border-[#F4EDF2]"
                      />
                      <div>
                        <p className="font-medium text-[#4B3049] m-0">{item.product_name}</p>
                        <p className="text-xs text-[#795376] m-0 mt-1">
                          {formatCurrency(item.unit_price)} × {item.quantity}
                        </p>
                      </div>
                    </div>
                    <p className="font-semibold text-[#4B3049] m-0">
                      {formatCurrency(item.line_total)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-[#F4EDF2] rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-[#4B3049] mb-4">Order Summary</h3>
                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#795376]">Placed</span>
                    <span className="text-[#4B3049] font-medium">
                      {formatDate(order.created_at)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#795376]">Payment</span>
                    <span className="text-[#4B3049] font-medium">
                      {order.payment_method} ({order.payment_status})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#795376]">Subtotal</span>
                    <span className="text-[#4B3049]">{formatCurrency(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#795376]">Shipping</span>
                    <span className="text-[#4B3049]">
                      {order.shipping_fee === 0
                        ? 'Free'
                        : formatCurrency(order.shipping_fee)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-[#E4D3DF] text-base font-bold text-[#4B3049]">
                    <span>Total</span>
                    <span>{formatCurrency(order.total)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#E4D3DF] rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-[#4B3049] mb-3">Shipping Address</h3>
                <p className="text-sm font-medium text-[#4B3049] m-0">
                  {order.address.full_name}
                </p>
                <p className="text-sm text-[#795376] m-0 mt-1">{order.address.phone}</p>
                <p className="text-sm text-[#795376] m-0 mt-1">
                  {order.address.address_line1}
                  {order.address.address_line2 ? `, ${order.address.address_line2}` : ''}
                </p>
                <p className="text-sm text-[#795376] m-0">
                  {order.address.city}, {order.address.state} {order.address.postal_code}
                </p>
                <p className="text-sm text-[#795376] m-0">{order.address.country}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel Order"
        message={`Are you sure you want to cancel Order #${order.id}? Reserved stock will be restored immediately.`}
        confirmLabel="Yes, Cancel Order"
        danger
        loading={cancelling}
        onConfirm={handleCancelOrder}
        onCancel={() => setConfirmCancel(false)}
      />
    </>
  );
};
