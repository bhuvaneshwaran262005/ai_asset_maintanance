import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { History as HistoryIcon, Star } from 'lucide-react';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import {
  STATUS_STYLES,
  formatCurrency,
  formatDateTime,
  getPaymentStatusLabel,
} from '../../utils/helpers';

const TechnicianHistory = () => {
  const { lastOrderEvent } = useSocket();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    try {
      const res = await api.get('/technician/orders');
      if (res.data.success) setOrders(res.data.data || []);
    } catch {
      toast.error('Failed to load job history');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (lastOrderEvent) loadHistory();
  }, [lastOrderEvent, loadHistory]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Order History</h1>

        <p className="text-sm text-slate-500 mt-1">
          All past and ongoing repairs assigned to your account.
        </p>

      </div>

      {loading ? (
        <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <HistoryIcon className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="mt-3 font-semibold text-slate-700">No job history yet</p>

        </div>

      ) : (
        <>

          <div className="md:hidden space-y-3">
            {orders.map((ord) => {
              const st = STATUS_STYLES[ord.status] || STATUS_STYLES.accepted;
              return (
                <div
                  key={ord._id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">
                        {ord.itemName} — {ord.model}
                      </p>

                      <p className="text-xs text-slate-500 mt-0.5">
                        {ord.user?.name || 'Customer'} • {ord.customerPhone}
                      </p>

                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${st.bg}`}
                    >
                      {st.label}
                    </span>

                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <span className="text-slate-500">
                      {formatDateTime(ord.completedAt || ord.createdAt)}
                    </span>

                    <div className="flex items-center gap-3">
                      {ord.rating && (
                        <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {ord.rating}
                        </span>

                      )}
                      {ord.status === 'completed' && (
                        <span
                          className={`font-bold ${
                            ord.paymentStatus === 'paid'
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {formatCurrency(ord.amount)} • {getPaymentStatusLabel(ord.paymentStatus)}
                        </span>

                      )}
                    </div>

                  </div>

                </div>

              );
            })}
          </div>

          <div className="hidden md:block bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Device</th>

                    <th className="px-4 py-3">Customer</th>

                    <th className="px-4 py-3">Status</th>

                    <th className="px-4 py-3">Amount</th>

                    <th className="px-4 py-3">Rating</th>

                    <th className="px-4 py-3">Date</th>

                  </tr>

                </thead>

                <tbody className="divide-y divide-slate-100">
                  {orders.map((ord) => {
                    const st = STATUS_STYLES[ord.status] || STATUS_STYLES.accepted;
                    return (
                      <tr key={ord._id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">
                            {ord.itemName}
                          </p>

                          <p className="text-xs text-slate-500">{ord.model}</p>

                        </td>

                        <td className="px-4 py-3">
                          <p className="text-slate-800">{ord.user?.name || 'Customer'}</p>

                          <p className="text-xs text-slate-500">{ord.customerPhone}</p>

                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${st.bg}`}
                          >
                            {st.label}
                          </span>

                        </td>

                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {ord.status === 'completed'
                            ? `${formatCurrency(ord.amount)} (${ord.paymentMethod?.toUpperCase()} • ${getPaymentStatusLabel(ord.paymentStatus)})`
                            : '—'}
                        </td>

                        <td className="px-4 py-3">
                          {ord.rating ? (
                            <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                              {ord.rating}
                            </span>

                          ) : (
                            <span className="text-xs text-slate-400">—</span>

                          )}
                        </td>

                        <td className="px-4 py-3 text-xs text-slate-500">
                          {formatDateTime(ord.completedAt || ord.createdAt)}
                        </td>

                      </tr>

                    );
                  })}
                </tbody>

              </table>

            </div>

          </div>

        </>

      )}
    </div>

  );
};

export default TechnicianHistory;
