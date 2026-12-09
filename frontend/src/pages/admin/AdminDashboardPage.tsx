import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign,
  Package,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { AdminDashboardData } from '../../types';
import { formatCurrency, formatDate, getOrderStatusBadge } from '../../utils/format';

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ success: boolean; data: AdminDashboardData }>('/admin/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(getErrorMessage(err, 'Unable to load dashboard analytics')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <div className="w-10 h-10 border-4 border-[#E4D3DF] border-t-[#4B3049] rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-6 text-rose-700">
        {error || 'Dashboard data unavailable.'}
      </div>
    );
  }

  const maxRevenue = Math.max(
    1,
    ...data.salesAnalytics.map((entry) => Number(entry.revenue) || 0)
  );

  const kpis = [
    {
      label: 'Total Revenue',
      value: formatCurrency(data.metrics.totalRevenue),
      icon: DollarSign,
      accent: 'bg-[#4B3049] text-white',
    },
    {
      label: 'Total Orders',
      value: String(data.metrics.totalOrders),
      icon: ShoppingBag,
      accent: 'bg-[#B08EAD] text-white',
    },
    {
      label: 'Total Products',
      value: String(data.metrics.totalProducts),
      icon: Package,
      accent: 'bg-[#F4EDF2] text-[#4B3049]',
    },
    {
      label: 'Customers',
      value: String(data.metrics.totalCustomers),
      icon: Users,
      accent: 'bg-[#F4EDF2] text-[#4B3049]',
    },
    {
      label: 'Pending Orders',
      value: String(data.metrics.pendingOrders),
      icon: Clock,
      accent: 'bg-amber-100 text-amber-800',
    },
    {
      label: 'Delivered Orders',
      value: String(data.metrics.deliveredOrders),
      icon: CheckCircle,
      accent: 'bg-emerald-100 text-emerald-800',
    },
  ];

  return (
    <div className="space-y-8">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {kpis.map(({ label, value, icon: Icon, accent }) => (
          <div
            key={label}
            className="bg-white border border-[#E4D3DF] rounded-2xl p-5 flex items-center justify-between shadow-sm"
          >
            <div>
              <p className="text-xs uppercase tracking-wider text-[#795376] m-0">{label}</p>
              <h3 className="text-2xl font-bold text-[#4B3049] m-0 mt-1">{value}</h3>
            </div>
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${accent}`}>
              <Icon className="w-6 h-6" />
            </div>
          </div>
        ))}
      </div>

      {/* Analytics + Low Stock */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white border border-[#E4D3DF] rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#B08EAD]" />
              <h2 className="text-lg font-semibold text-[#4B3049] m-0">
                Sales Analytics (Last 14 Days)
              </h2>
            </div>
            <span className="text-xs text-[#795376]">Excluding cancelled orders</span>
          </div>

          {data.salesAnalytics.length === 0 ? (
            <div className="py-14 text-center bg-[#fbf9ff] rounded-xl text-sm text-[#795376]">
              No orders recorded in the last 14 days yet. Sales trends will appear as orders
              arrive.
            </div>
          ) : (
            <div className="space-y-3">
              {data.salesAnalytics.map((point) => {
                const widthPct = Math.max(8, Math.round((point.revenue / maxRevenue) * 100));
                return (
                  <div key={point.day} className="grid grid-cols-12 items-center gap-3 text-xs">
                    <span className="col-span-3 sm:col-span-2 text-[#795376] font-medium">
                      {point.day}
                    </span>
                    <div className="col-span-6 sm:col-span-7 bg-[#F4EDF2] rounded-full h-4 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#B08EAD] to-[#4B3049] rounded-full"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <span className="col-span-3 text-right font-semibold text-[#4B3049]">
                      {formatCurrency(point.revenue)} ({point.order_count})
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {data.statusBreakdown.length > 0 && (
            <div className="mt-6 pt-5 border-t border-[#F4EDF2] flex flex-wrap gap-3">
              {data.statusBreakdown.map((item) => (
                <div
                  key={item.status}
                  className="px-3.5 py-2 rounded-xl bg-[#fbf9ff] border border-[#E4D3DF] text-xs"
                >
                  <span className="text-[#795376]">{item.status}: </span>
                  <strong className="text-[#4B3049]">{item.count}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low Stock Alert */}
        <div className="bg-white border border-[#E4D3DF] rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600" />
              <h2 className="text-lg font-semibold text-[#4B3049] m-0">Low Stock Alerts</h2>
            </div>
            <Link to="/admin/products" className="text-xs text-[#B08EAD] font-medium">
              Restock
            </Link>
          </div>

          {data.lowStockProducts.length === 0 ? (
            <p className="text-sm text-[#795376] py-8 text-center">
              All products are sufficiently stocked (&gt; 5 units).
            </p>
          ) : (
            <div className="space-y-3">
              {data.lowStockProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#fbf9ff] border border-[#F4EDF2]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={prod.image}
                      alt={prod.name}
                      className="w-10 h-10 rounded-lg object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#4B3049] m-0 truncate">
                        {prod.name}
                      </p>
                      <p className="text-xs text-[#795376] m-0">{prod.category_name}</p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 ${
                      prod.stock_quantity === 0
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {prod.stock_quantity} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white border border-[#E4D3DF] rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-semibold text-[#4B3049] m-0">Recent Orders</h2>
          <Link to="/admin/orders" className="text-xs font-medium text-[#B08EAD]">
            Manage All Orders →
          </Link>
        </div>

        {data.recentOrders.length === 0 ? (
          <p className="text-sm text-[#795376] py-6 text-center">No orders placed yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E4D3DF] text-xs uppercase text-[#795376]">
                  <th className="py-3 px-2">Order</th>
                  <th className="py-3 px-2">Customer</th>
                  <th className="py-3 px-2">Date</th>
                  <th className="py-3 px-2">Payment</th>
                  <th className="py-3 px-2">Total</th>
                  <th className="py-3 px-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EDF2] text-sm">
                {data.recentOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#fbf9ff]">
                    <td className="py-3 px-2 font-semibold text-[#4B3049]">#{order.id}</td>
                    <td className="py-3 px-2">
                      <div className="text-[#4B3049] font-medium">{order.customer_name}</div>
                      <div className="text-xs text-[#795376]">{order.customer_email}</div>
                    </td>
                    <td className="py-3 px-2 text-[#795376]">
                      {formatDate(order.created_at)}
                    </td>
                    <td className="py-3 px-2 text-[#795376]">
                      {order.payment_method} ({order.payment_status})
                    </td>
                    <td className="py-3 px-2 font-semibold text-[#4B3049]">
                      {formatCurrency(order.total)}
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${getOrderStatusBadge(
                          order.status
                        )}`}
                      >
                        {order.status}
                      </span>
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
};
