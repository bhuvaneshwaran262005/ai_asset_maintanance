import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  DollarSign,
  Calendar,
  TrendingUp,
  Award,
  Clock,
  Phone,
  MapPin,
} from 'lucide-react';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import StatCard from '../../components/StatCard';
import { formatCurrency, formatDateTime } from '../../utils/helpers';

const TechnicianEarnings = () => {
  const [searchParams] = useSearchParams();
  const { lastOrderEvent } = useSocket();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState(() =>
    searchParams.get('tab') === 'pending' ? 'pending' : 'paid'
  );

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

  const paidList = data?.recentTransactions || [];
  const pendingList = data?.pendingTransactions || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Earnings</h1>
        <p className="text-sm text-slate-500 mt-1">
          Summary of payments collected and pending customer payments. Click Pending Amount to see who owes payment.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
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
          subtitle={`${data?.completedCount || 0} paid jobs`}
          icon={Award}
          accent="amber"
          active={activeTab === 'paid'}
          onClick={() => setActiveTab('paid')}
        />
        <StatCard
          title="Pending Amount"
          value={formatCurrency(data?.pendingAmount)}
          subtitle={`${data?.pendingCount || 0} customer(s) • Tap to view`}
          icon={Clock}
          accent="rose"
          active={activeTab === 'pending'}
          onClick={() => setActiveTab('pending')}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-bold text-slate-900">
            {activeTab === 'pending'
              ? `Pending Customer Payments (${pendingList.length})`
              : `Completed & Paid Payments (${paidList.length})`}
          </h2>

          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('paid')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'paid'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Paid ({paidList.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('pending')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'pending'
                  ? 'bg-white text-rose-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Pending ({pendingList.length})
            </button>
          </div>
        </div>

        {activeTab === 'pending' ? (
          pendingList.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">
              No pending customer payments! All completed jobs have been paid.
            </p>
          ) : (
            <>
              <div className="md:hidden divide-y divide-slate-100">
                {pendingList.map((tx) => {
                  const phone = tx.customerPhone || tx.user?.phone;
                  return (
                    <div key={tx._id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-bold text-slate-900 text-sm">
                            {tx.user?.name || 'Customer'}
                          </p>
                          <p className="text-xs text-slate-600">
                            {tx.itemName} ({tx.model})
                          </p>
                          {tx.customerAddress && (
                            <p className="text-xs text-slate-500 flex items-start gap-1 mt-1">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                              <span>{tx.customerAddress}</span>
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-rose-700 text-sm">
                            {formatCurrency(tx.amount)}
                          </p>
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
                            Pending
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                        <span className="text-slate-400">
                          {formatDateTime(tx.completedAt)}
                        </span>
                        {phone && (
                          <a
                            href={`tel:${phone}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700 font-semibold"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            {phone}
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Phone</th>
                      <th className="px-4 py-3">Device &amp; Address</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Pending Amount</th>
                      <th className="px-4 py-3">Completed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pendingList.map((tx) => {
                      const phone = tx.customerPhone || tx.user?.phone;
                      return (
                        <tr key={tx._id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {tx.user?.name || 'Customer'}
                          </td>
                          <td className="px-4 py-3">
                            {phone ? (
                              <a
                                href={`tel:${phone}`}
                                className="inline-flex items-center gap-1.5 text-brand-600 hover:text-brand-700 font-semibold"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                {phone}
                              </a>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-800">
                              {tx.itemName} ({tx.model})
                            </p>
                            {tx.customerAddress && (
                              <p className="text-xs text-slate-500">
                                {tx.customerAddress}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-amber-100 text-amber-800">
                              Pending
                            </span>
                          </td>
                          <td className="px-4 py-3 font-bold text-rose-700">
                            {formatCurrency(tx.amount)}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {formatDateTime(tx.completedAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )
        ) : paidList.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No completed payments recorded yet.
          </p>
        ) : (
          <>
            <div className="md:hidden divide-y divide-slate-100">
              {paidList.map((tx) => (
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
                  {paidList.map((tx) => (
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
