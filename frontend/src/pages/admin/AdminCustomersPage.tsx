import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { api, getErrorMessage } from '../../services/api';
import { AdminUser, Pagination } from '../../types';
import { formatCurrency, formatDate } from '../../utils/format';

export const AdminCustomersPage: React.FC = () => {
  const { showToast } = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get<{ success: boolean; data: AdminUser[]; pagination: Pagination }>(
        `/admin/users?page=${page}&limit=20&search=${encodeURIComponent(search)}`
      )
      .then((res) => {
        setUsers(res.data.data);
        setPagination(res.data.pagination);
      })
      .catch((err) => showToast(getErrorMessage(err, 'Unable to load users'), 'error'))
      .finally(() => setLoading(false));
  }, [page, search, showToast]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[#4B3049] m-0">Customer Directory</h2>
        <p className="text-sm text-[#795376] m-0 mt-1">
          View registered PillowWorld accounts, order activity, and lifetime value.
        </p>
      </div>

      <div className="bg-white border border-[#E4D3DF] rounded-2xl p-4 flex items-center gap-3">
        <Search className="w-4 h-4 text-[#795376]" />
        <input
          type="text"
          placeholder="Search users by name or email..."
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          className="flex-1 border-0 outline-none text-sm text-[#4B3049]"
        />
      </div>

      <div className="bg-white border border-[#E4D3DF] rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-16 flex justify-center">
            <div className="w-8 h-8 border-4 border-[#E4D3DF] border-t-[#4B3049] rounded-full animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#fbf9ff] border-b border-[#E4D3DF] text-xs uppercase text-[#795376]">
                  <th className="py-3.5 px-4">Name</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Orders</th>
                  <th className="py-3.5 px-4">Total Spent</th>
                  <th className="py-3.5 px-4">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EDF2] text-sm">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#fbf9ff]">
                    <td className="py-3.5 px-4 font-semibold text-[#4B3049]">{u.name}</td>
                    <td className="py-3.5 px-4 text-[#795376]">{u.email}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          u.role === 'admin'
                            ? 'bg-[#4B3049] text-white'
                            : 'bg-[#F4EDF2] text-[#4B3049]'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#4B3049]">{u.orders_count}</td>
                    <td className="py-3.5 px-4 font-semibold text-[#4B3049]">
                      {formatCurrency(u.total_spent)}
                    </td>
                    <td className="py-3.5 px-4 text-[#795376]">{formatDate(u.created_at)}</td>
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
    </div>
  );
};
