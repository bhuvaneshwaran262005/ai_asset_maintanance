import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Search, Eye, X } from 'lucide-react';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import {
  STATUS_STYLES,
  formatCurrency,
  formatDateTime,
  getPaymentStatusLabel,
} from '../../utils/helpers';

const AdminOrders = () => {
  const { lastOrderEvent } = useSocket();
  const [orders, setOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [filters, setFilters] = useState({
    search: '',
    status: '',
    serviceItem: '',
    technician: '',
    startDate: '',
    endDate: '',
  });

  useEffect(() => {
    Promise.all([
      api.get('/items?all=true'),
      api.get('/admin/technicians?limit=100'),
    ])
      .then(([itemRes, techRes]) => {
        setItems(itemRes.data.data || []);
        setTechnicians(techRes.data.data?.technicians || []);
      })
      .catch(() => {});
  }, []);

  const loadOrders = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const params = { page, limit: 10 };
        Object.entries(filters).forEach(([k, v]) => {
          if (v) params[k] = v;
        });

        const { data } = await api.get('/admin/orders', { params });
        if (data.success) {
          setOrders(data.data.orders || []);
          setPagination(data.data.pagination);
        }
      } catch {
        toast.error('Failed to fetch orders');
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    loadOrders(1);
  }, [loadOrders]);

  useEffect(() => {
    if (lastOrderEvent) {
      loadOrders(pagination.page);
    }
  }, [lastOrderEvent]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Orders Management</h1>

        <p className="text-sm text-slate-500 mt-1">
          Filter and inspect every service booking across the platform.
        </p>

      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
            placeholder="Search model, item, address..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm outline-none"
          />
        </div>

        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none"
        >
          <option value="">All Statuses</option>

          <option value="pending">Pending</option>

          <option value="accepted">Accepted</option>

          <option value="reached">Reached</option>

          <option value="in_progress">In Progress</option>

          <option value="completed">Completed</option>

          <option value="cancelled">Cancelled</option>

          <option value="expired">Expired</option>

        </select>

        <select
          value={filters.serviceItem}
          onChange={(e) =>
            setFilters({ ...filters, serviceItem: e.target.value })
          }
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none"
        >
          <option value="">All Items</option>

          {items.map((item) => (
            <option key={item._id} value={item._id}>
              {item.name}
            </option>

          ))}
        </select>

        <select
          value={filters.technician}
          onChange={(e) =>
            setFilters({ ...filters, technician: e.target.value })
          }
          className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none"
        >
          <option value="">All Technicians</option>

          {technicians.map((t) => (
            <option key={t._id} value={t._id}>
              {t.name}
            </option>

          ))}
        </select>

        <div className="flex gap-2">
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) =>
              setFilters({ ...filters, startDate: e.target.value })
            }
            className="w-full px-2 py-2 rounded-xl border border-slate-300 text-xs outline-none"
            title="Start date"
          />
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
            className="w-full px-2 py-2 rounded-xl border border-slate-300 text-xs outline-none"
            title="End date"
          />
        </div>

      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="md:hidden divide-y divide-slate-100">
          {loading ? (
            <p className="p-6 text-center text-sm text-slate-400">Loading orders...</p>

          ) : orders.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-400">No orders found.</p>

          ) : (
            orders.map((ord) => {
              const st = STATUS_STYLES[ord.status] || STATUS_STYLES.pending;
              return (
                <div key={ord._id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {ord.itemName} — {ord.model}
                      </p>

                      <p className="text-xs text-slate-500">
                        {ord.user?.name || 'N/A'} • Tech: {ord.technician?.name || 'Unassigned'}
                      </p>

                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${st.bg}`}
                    >
                      {st.label}
                    </span>

                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <span className="text-slate-400">{formatDateTime(ord.createdAt)}</span>

                    <div className="flex items-center gap-2">
                      {ord.amount > 0 && (
                        <span className="font-bold text-emerald-700">
                          {formatCurrency(ord.amount)}
                        </span>

                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(ord)}
                        className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                    </div>

                  </div>

                </div>

              );
            })
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Item &amp; Model</th>

                <th className="px-4 py-3">Customer</th>

                <th className="px-4 py-3">Technician</th>

                <th className="px-4 py-3">Status</th>

                <th className="px-4 py-3">Amount</th>

                <th className="px-4 py-3">Created</th>

                <th className="px-4 py-3 text-right">Detail</th>

              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-400">
                    Loading orders...
                  </td>

                </tr>

              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-400">
                    No orders found.
                  </td>

                </tr>

              ) : (
                orders.map((ord) => {
                  const st = STATUS_STYLES[ord.status] || STATUS_STYLES.pending;
                  return (
                    <tr key={ord._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {ord.itemName}
                        </p>

                        <p className="text-xs text-slate-500">{ord.model}</p>

                      </td>

                      <td className="px-4 py-3">
                        <p className="text-slate-800">{ord.user?.name || 'N/A'}</p>

                        <p className="text-xs text-slate-500">{ord.customerPhone}</p>

                      </td>

                      <td className="px-4 py-3 text-slate-700">
                        {ord.technician?.name || (
                          <span className="text-xs text-slate-400">Unassigned</span>

                        )}
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${st.bg}`}
                        >
                          {st.label}
                        </span>

                      </td>

                      <td className="px-4 py-3 font-semibold text-slate-900">
                        {ord.amount > 0 ? formatCurrency(ord.amount) : '—'}
                      </td>

                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(ord.createdAt)}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(ord)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                      </td>

                    </tr>

                  );
                })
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
              onClick={() => loadOrders(pagination.page - 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 disabled:opacity-40"
            >
              Prev
            </button>

            <button
              type="button"
              disabled={pagination.page >= pagination.pages}
              onClick={() => loadOrders(pagination.page + 1)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 disabled:opacity-40"
            >
              Next
            </button>

          </div>

        </div>

      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900">
                Order #{selectedOrder._id.slice(-8).toUpperCase()}
              </h3>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>

            </div>

            <div className="text-sm space-y-2">
              <p>
                <span className="font-semibold">Item:</span>{' '}

                {selectedOrder.itemName} ({selectedOrder.model})
              </p>

              {selectedOrder.specification && (
                <p>
                  <span className="font-semibold">Specs:</span>{' '}

                  {selectedOrder.specification}
                </p>

              )}
              <p>
                <span className="font-semibold">Complaint:</span>{' '}

                {selectedOrder.complaint}
              </p>

              <p>
                <span className="font-semibold">Customer:</span>{' '}

                {selectedOrder.user?.name} • {selectedOrder.customerPhone}
              </p>

              <p>
                <span className="font-semibold">Address:</span>{' '}

                {selectedOrder.customerAddress}
              </p>

              <p>
                <span className="font-semibold">Technician:</span>{' '}

                {selectedOrder.technician?.name || 'Unassigned'}
              </p>

              <p>
                <span className="font-semibold">Payment:</span>{' '}

                {selectedOrder.amount > 0
                  ? `${formatCurrency(selectedOrder.amount)} (${selectedOrder.paymentMethod?.toUpperCase()} • ${getPaymentStatusLabel(selectedOrder.paymentStatus)})`
                  : 'Pending'}
              </p>

              {selectedOrder.serviceNotes && (
                <p>
                  <span className="font-semibold">Service Notes:</span>{' '}

                  {selectedOrder.serviceNotes}
                </p>

              )}
              {selectedOrder.review && (
                <p>
                  <span className="font-semibold">Customer Review:</span>{' '}

                  {selectedOrder.rating}/5 — &ldquo;{selectedOrder.review}&rdquo;

                </p>

              )}
            </div>

          </div>

        </div>

      )}
    </div>

  );
};

export default AdminOrders;
