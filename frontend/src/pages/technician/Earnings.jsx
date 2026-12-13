import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { DollarSign, Calendar, TrendingUp, Award } from 'lucide-react';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import StatCard from '../../components/StatCard';
import { formatCurrency, formatDateTime } from '../../utils/helpers';

const TechnicianEarnings = () => {
  const { lastOrderEvent } = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadEarnings = useCallback(async () => {
    try {
      const res = await api.get('/technician/earnings');
      if (res.data.success) setData(res.data.data);
    } catch {
      toast.error('Failed to load earnings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEarnings();
  }, [loadEarnings]);

  useEffect(() => {
    if (lastOrderEvent) loadEarnings();
  }, [lastOrderEvent, loadEarnings]);

  if (loading) {
    return (
      <div className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Earnings</h1>

        <p className="text-sm text-slate-500 mt-1">
          Summary of payments collected from completed service jobs.
        </p>

      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Today"
          value={formatCurrency(data?.today)}
          icon={DollarSign}
          accent="emerald"
        />
        <StatCard
          title="This Week"
          value={formatCurrency(data?.week)}
          icon={Calendar}
          accent="blue"
        />
        <StatCard
          title="This Month"
          value={formatCurrency(data?.month)}
          icon={TrendingUp}
          accent="purple"
        />
        <StatCard
          title="Total Lifetime"
          value={formatCurrency(data?.total)}
          subtitle={`${data?.completedCount || 0} completed jobs`}
          icon={Award}
          accent="amber"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-bold text-slate-900">Recent Completed Payments</h2>

        </div>

        {(data?.recentTransactions || []).length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No completed payments recorded yet.
          </p>

        ) : (
          <>
            <div className="md:hidden divide-y divide-slate-100">
              {data.recentTransactions.map((tx) => (
                <div key={tx._id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">
                      {tx.itemName} ({tx.model})
                    </p>

                    <p className="text-xs text-slate-500">
                      {tx.user?.name || 'Customer'} • {formatDateTime(tx.completedAt)}
                    </p>

                  </div>

                  <div className="text-right">
                    <p className="font-bold text-emerald-700 text-sm">
                      {formatCurrency(tx.amount)}
                    </p>

                    <p className="text-[11px] uppercase font-semibold text-slate-500">
                      {tx.paymentMethod}
                    </p>

                  </div>

                </div>

              ))}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Item</th>

                    <th className="px-4 py-3">Customer</th>

                    <th className="px-4 py-3">Method</th>

                    <th className="px-4 py-3">Amount</th>

                    <th className="px-4 py-3">Completed</th>

                  </tr>

                </thead>

                <tbody className="divide-y divide-slate-100">
                  {data.recentTransactions.map((tx) => (
                    <tr key={tx._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {tx.itemName} ({tx.model})
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        {tx.user?.name || 'Customer'}
                      </td>

                      <td className="px-4 py-3 uppercase text-xs font-semibold text-slate-700">
                        {tx.paymentMethod}
                      </td>

                      <td className="px-4 py-3 font-bold text-emerald-700">
                        {formatCurrency(tx.amount)}
                      </td>

                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDateTime(tx.completedAt)}
                      </td>

                    </tr>

                  ))}
                </tbody>

              </table>

            </div>

          </>

        )}
      </div>

    </div>

  );
};

export default TechnicianEarnings;
