import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Search, Star, ShieldBan, ShieldCheck, History, X } from 'lucide-react';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import { formatCurrency, formatDateTime, STATUS_STYLES } from '../../utils/helpers';

const AdminTechnicians = () => {
  const { lastOrderEvent } = useSocket();
  const [technicians, setTechnicians] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [historyModal, setHistoryModal] = useState({ tech: null, orders: [] });

  const loadTechnicians = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const params = { page, limit: 10 };
        if (search.trim()) params.search = search.trim();
        const { data } = await api.get('/admin/technicians', { params });
        if (data.success) {
          setTechnicians(data.data.technicians || []);
          setPagination(data.data.pagination);
        }
      } catch {
        toast.error('Failed to load technicians');
      } finally {
        setLoading(false);
      }
    },
    [search]
  );

  useEffect(() => {
    loadTechnicians(1);
  }, [loadTechnicians]);

  useEffect(() => {
    if (lastOrderEvent) {
      loadTechnicians(pagination.page);
    }
  }, [lastOrderEvent]);

  const handleToggleBlock = async (tech) => {
    try {
      const { data } = await api.put(`/admin/users/${tech._id}/block`, {
        isActive: !tech.isActive,
      });
      toast.success(data.message);
      loadTechnicians(pagination.page);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const openOrderHistory = async (tech) => {
    try {
      const { data } = await api.get(`/admin/technicians/${tech._id}/orders`);
      setHistoryModal({ tech, orders: data.data || [] });
    } catch {
      toast.error('Failed to load technician history');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Technicians Management
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            Monitor service skills, ratings, earnings, and job history.
          </p>

        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search technician..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 bg-white text-sm outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="md:hidden divide-y divide-slate-100">
          {loading ? (
            <p className="p-6 text-center text-sm text-slate-400">Loading technicians...</p>

          ) : technicians.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-400">No technicians found.</p>

          ) : (
            technicians.map((t) => (
              <div key={t._id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{t.name}</p>

                    <p className="text-xs text-slate-500">
                      {t.phone} • {t.experience || 0} yrs exp
                    </p>

                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      t.isActive
                        ? t.isAvailable
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                        : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    {!t.isActive ? 'Blocked' : t.isAvailable ? 'Online' : 'Offline'}
                  </span>

                </div>

                <div className="flex flex-wrap gap-1">
                  {(t.serviceItems || []).map((item) => (
                    <span
                      key={item._id}
                      className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 text-xs font-medium"
                    >
                      {item.name}
                    </span>

                  ))}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <div className="space-x-3">
                    <span className="font-semibold text-slate-800">{t.completedJobs} jobs</span>

                    <span className="font-bold text-emerald-700">{formatCurrency(t.totalEarnings)}</span>

                    {t.averageRating > 0 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {t.averageRating}
                      </span>

                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openOrderHistory(t)}
                      className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                    >
                      <History className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleBlock(t)}
                      className={`p-2 rounded-lg ${
                        t.isActive
                          ? 'text-amber-600 hover:bg-amber-50'
                          : 'text-emerald-600 hover:bg-emerald-50'
                      }`}
                    >
                      {t.isActive ? (
                        <ShieldBan className="w-4 h-4" />
                      ) : (
                        <ShieldCheck className="w-4 h-4" />
                      )}
                    </button>

                  </div>

                </div>

              </div>

            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Technician</th>

                <th className="px-4 py-3">Service Items</th>

                <th className="px-4 py-3">Rating</th>

                <th className="px-4 py-3">Jobs &amp; Earnings</th>

                <th className="px-4 py-3">Status</th>

                <th className="px-4 py-3 text-right">Actions</th>

              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center text-slate-400">
                    Loading technicians...
                  </td>

                </tr>

              ) : technicians.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center text-slate-400">
                    No technicians found.
                  </td>

                </tr>

              ) : (
                technicians.map((t) => (
                  <tr key={t._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{t.name}</p>

                      <p className="text-xs text-slate-500">
                        {t.phone} • {t.experience || 0} yrs exp
                      </p>

                      <p className="text-[11px] text-slate-400">
                        Loc: {t.location?.coordinates?.[1]?.toFixed(3)},{' '}
                        {t.location?.coordinates?.[0]?.toFixed(3)}
                      </p>

                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {(t.serviceItems || []).map((item) => (
                          <span
                            key={item._id}
                            className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 text-xs font-medium"
                          >
                            {item.name}
                          </span>

                        ))}
                      </div>

                    </td>

                    <td className="px-4 py-3">
                      {t.averageRating > 0 ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                          <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                          {t.averageRating} ({t.totalRatings})
                        </span>

                      ) : (
                        <span className="text-xs text-slate-400">No ratings</span>

                      )}
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {t.completedJobs} jobs
                      </p>

                      <p className="text-xs font-semibold text-emerald-700">
                        {formatCurrency(t.totalEarnings)}
                      </p>

                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          t.isActive
                            ? t.isAvailable
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {!t.isActive
                          ? 'Blocked'
                          : t.isAvailable
                          ? 'Online'
                          : 'Offline'}
                      </span>

                    </td>

                    <td className="px-4 py-3 text-right space-x-1">
                      <button
                        type="button"
                        onClick={() => openOrderHistory(t)}
                        className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                        title="Order history"
                      >
                        <History className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleBlock(t)}
                        className={`p-1.5 rounded-lg ${
                          t.isActive
                            ? 'text-amber-600 hover:bg-amber-50'
                            : 'text-emerald-600 hover:bg-emerald-50'
                        }`}
                        title={t.isActive ? 'Block technician' : 'Unblock technician'}
                      >
                        {t.isActive ? (
                          <ShieldBan className="w-4 h-4" />
                        ) : (
                          <ShieldCheck className="w-4 h-4" />
                        )}
                      </button>

                    </td>

                  </tr>

                ))
              )}
            </tbody>

          </table>

        </div>

        <div className="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
          <span>
            Page {pagination.page} of {pagination.pages} ({pagination.total} total)
          </span>

          <div className="space-x-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => loadTechnicians(pagination.page - 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 disabled:opacity-40"
            >
              Prev
            </button>

            <button
              type="button"
              disabled={pagination.page >= pagination.pages}
              onClick={() => loadTechnicians(pagination.page + 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 disabled:opacity-40"
            >
              Next
            </button>

          </div>

        </div>

      </div>

      {historyModal.tech && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl space-y-4 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900">
                Order History — {historyModal.tech.name}
              </h3>

              <button
                type="button"
                onClick={() => setHistoryModal({ tech: null, orders: [] })}
                className="p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>

            </div>

            <div className="overflow-y-auto space-y-2.5 flex-1">
              {historyModal.orders.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">
                  No orders assigned to this technician yet.
                </p>

              ) : (
                historyModal.orders.map((ord) => {
                  const st = STATUS_STYLES[ord.status] || STATUS_STYLES.accepted;
                  return (
                    <div
                      key={ord._id}
                      className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {ord.itemName} — {ord.model}
                        </p>

                        <p className="text-xs text-slate-500">
                          Customer: {ord.user?.name} • {formatDateTime(ord.createdAt)}
                        </p>

                      </div>

                      <div className="text-right">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${st.bg}`}
                        >
                          {st.label}
                        </span>

                        {ord.amount > 0 && (
                          <p className="text-xs font-bold text-emerald-700 mt-1">
                            {formatCurrency(ord.amount)}
                          </p>

                        )}
                      </div>

                    </div>

                  );
                })
              )}
            </div>

          </div>

        </div>

      )}
    </div>

  );
};

export default AdminTechnicians;
