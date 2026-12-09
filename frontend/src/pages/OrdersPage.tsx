import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package } from 'lucide-react';
import { api, getErrorMessage } from '../services/api';
import { Order, Pagination } from '../types';
import { formatCurrency, formatDate, getOrderStatusBadge } from '../utils/format';

export const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .get<{ success: boolean; data: Order[]; pagination: Pagination }>(
        `/orders?page=${page}&limit=10`
      )
      .then((res) => {
        setOrders(res.data.data);
        setPagination(res.data.pagination);
      })
      .catch((err) => setError(getErrorMessage(err, 'Unable to load orders')))
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <>
      <section className="breadcrumb_part">
        <div className="container">
          <div className="breadcrumb_iner">
            <h2>My Orders</h2>
          </div>
        </div>
      </section>

      <section className="section_padding">
        <div className="container">
          {loading ? (
            <div className="py-16 text-center">
              <div className="w-10 h-10 border-4 border-[#E4D3DF] border-t-[#4B3049] rounded-full animate-spin mx-auto" />
            </div>
          ) : error ? (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-center text-rose-700">
              {error}
            </div>
          ) : orders.length === 0 ? (
            <div className="bg-[#F4EDF2] rounded-2xl p-12 text-center max-w-lg mx-auto">
              <Package className="w-12 h-12 text-[#B08EAD] mx-auto mb-4" />
              <h3 className="text-2xl text-[#4B3049] mb-2">No orders yet</h3>
              <p className="text-sm text-[#795376] mb-6">
                Once you place an order, you can track delivery updates and manage eligible
                cancellations right here.
              </p>
              <Link to="/products" className="btn_1">
                Explore Products
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white border border-[#E4D3DF] rounded-xl p-6 shadow-sm hover:shadow-md transition"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#F4EDF2]">
                    <div>
                      <span className="text-xs uppercase tracking-wider text-[#795376]">
                        Order #{order.id}
                      </span>
                      <h4 className="text-lg font-semibold text-[#4B3049] m-0">
                        Placed on {formatDate(order.created_at)}
                      </h4>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold border ${getOrderStatusBadge(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
                      <span className="text-lg font-bold text-[#4B3049]">
                        {formatCurrency(order.total)}
                      </span>
                      <Link
                        to={`/orders/${order.id}`}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F4EDF2] hover:bg-[#B08EAD] text-[#4B3049] hover:text-white text-xs font-semibold transition"
                      >
                        <span>View &amp; Track</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>

                  <div className="pt-4 flex flex-wrap gap-4 items-center justify-between">
                    <div className="flex flex-wrap gap-3">
                      {order.items.slice(0, 3).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-2.5 bg-[#fbf9ff] px-3 py-2 rounded-lg border border-[#F4EDF2]"
                        >
                          <img
                            src={item.product_image}
                            alt={item.product_name}
                            className="w-10 h-10 rounded object-cover"
                          />
                          <div>
                            <p className="text-xs font-medium text-[#4B3049] m-0">
                              {item.product_name}
                            </p>
                            <p className="text-xs text-[#795376] m-0">
                              Qty {item.quantity} · {formatCurrency(item.unit_price)}
                            </p>
                          </div>
                        </div>
                      ))}
                      {order.items.length > 3 && (
                        <span className="self-center text-xs text-[#795376]">
                          +{order.items.length - 3} more item(s)
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-[#795376]">
                      Payment: <strong>{order.payment_method}</strong> ({order.payment_status})
                    </div>
                  </div>
                </div>
              ))}

              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-4">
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
            </div>
          )}
        </div>
      </section>
    </>
  );
};
