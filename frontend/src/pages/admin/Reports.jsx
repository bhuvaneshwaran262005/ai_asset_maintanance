import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Download } from 'lucide-react';
import api from '../../api/axios';
import { formatCurrency, formatDateTime } from '../../utils/helpers';

const AdminReports = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState('completed');

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const params = { limit: 1000 };
      if (status) params.status = status;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const { data } = await api.get('/admin/orders', { params });
      if (data.success) setOrders(data.data.orders || []);
    } catch {
      toast.error('Failed to generate report');
    } finally {
      setLoading(false);
    }
  }, [status, startDate, endDate]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const totalRevenue = orders.reduce((acc, o) => acc + (o.amount || 0), 0);

  const exportCsv = () => {
    const headers = [
      'Order ID',
      'Date',
      'Item',
      'Model',
      'Customer',
      'Technician',
      'Status',
      'Amount',
      'Payment Method',
      'Rating',
    ];
    const escapeCsv = (val) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = orders.map((o) =>
      [
        o._id,
        new Date(o.createdAt).toISOString(),
        o.itemName,
        o.model,
        o.user?.name || '',
        o.technician?.name || '',
        o.status,
        o.amount || 0,
        o.paymentMethod || '',
        o.rating || '',
      ]
        .map(escapeCsv)
        .join(',')
    );

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `asset-management-report-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('CSV report downloaded');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Revenue &amp; Service Reports
          </h1>

          <p className="text-sm text-slate-500 mt-1">
            Filter service records and export financial summaries to CSV.
          </p>

        </div>

        <button
          type="button"
          onClick={exportCsv}
          disabled={orders.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold shadow-sm"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>

      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none"
          >
            <option value="">All Statuses</option>

            <option value="completed">Completed</option>

            <option value="pending">Pending</option>

            <option value="cancelled">Cancelled</option>

            <option value="expired">Expired</option>

          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none"
          />
        </div>

        <div className="text-right">
          <p className="text-xs text-slate-500">
            {orders.length} matching orders
          </p>

          <p className="text-lg font-bold text-emerald-700">
            Total Revenue: {formatCurrency(totalRevenue)}
          </p>

        </div>

      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="md:hidden divide-y divide-slate-100">
          {loading ? (
            <p className="p-6 text-center text-sm text-slate-400">Loading report...</p>

          ) : orders.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-400">No records match your filters.</p>

          ) : (
            orders.map((o) => (
              <div key={o._id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-slate-900 text-sm">
                    {o.itemName} ({o.model})
                  </p>

                  <p className="text-xs text-slate-500">
                    {o.user?.name || 'N/A'} • {o.technician?.name || '—'}
                  </p>

                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {formatDateTime(o.completedAt || o.createdAt)}
                  </p>

                </div>

                <div className="text-right">
                  <p className="font-bold text-slate-900 text-sm">
                    {formatCurrency(o.amount)}
                  </p>

                  <p className="text-[11px] uppercase font-semibold text-slate-500">
                    {o.paymentMethod || o.status}
                  </p>

                </div>

              </div>

            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>

                <th className="px-4 py-3">Item / Model</th>

                <th className="px-4 py-3">Customer</th>

                <th className="px-4 py-3">Technician</th>

                <th className="px-4 py-3">Payment</th>

                <th className="px-4 py-3 text-right">Amount</th>

              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center text-slate-400">
                    Loading report...
                  </td>

                </tr>

              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center text-slate-400">
                    No records match your filters.
                  </td>

                </tr>

              ) : (
                orders.map((o) => (
                  <tr key={o._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(o.completedAt || o.createdAt)}
                    </td>

                    <td className="px-4 py-3 font-medium text-slate-900">
                      {o.itemName} ({o.model})
                    </td>

                    <td className="px-4 py-3 text-slate-700">
                      {o.user?.name || 'N/A'}
                    </td>

                    <td className="px-4 py-3 text-slate-700">
                      {o.technician?.name || '—'}
                    </td>

                    <td className="px-4 py-3 uppercase text-xs font-semibold text-slate-600">
                      {o.paymentMethod || o.status}
                    </td>

                    <td className="px-4 py-3 text-right font-bold text-slate-900">
                      {formatCurrency(o.amount)}
                    </td>

                  </tr>

                ))
              )}
            </tbody>

          </table>

        </div>

      </div>

    </div>

  );
};

export default AdminReports;
