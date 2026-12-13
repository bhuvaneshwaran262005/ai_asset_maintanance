import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import {
  Users,
  Wrench,
  ClipboardList,
  Clock,
  CheckCircle2,
  XCircle,
  DollarSign,
  TrendingUp,
  Star,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import StatCard from '../../components/StatCard';
import { formatCurrency } from '../../utils/helpers';

const PIE_COLORS = [
  '#2563eb',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ef4444',
  '#06b6d4',
  '#ec4899',
];

const AdminDashboard = () => {
  const { lastOrderEvent } = useSocket();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async () => {
    try {
      const res = await api.get('/admin/stats');
      if (res.data.success) setStats(res.data.data);
    } catch {
      toast.error('Failed to load admin statistics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (lastOrderEvent) loadStats();
  }, [lastOrderEvent, loadStats]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="h-28 bg-white rounded-2xl border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  const s = stats?.summary || {};
  const charts = stats?.charts || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Overview</h1>
        <p className="text-sm text-slate-500 mt-1">
          Platform performance, orders breakdown, revenue metrics, and top technicians.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Users" value={s.totalUsers || 0} icon={Users} accent="blue" />
        <StatCard
          title="Technicians"
          value={s.totalTechnicians || 0}
          icon={Wrench}
          accent="indigo"
        />
        <StatCard
          title="Total Orders"
          value={s.totalOrders || 0}
          icon={ClipboardList}
          accent="purple"
        />
        <StatCard
          title="Pending Orders"
          value={s.pendingOrders || 0}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="In Progress"
          value={s.inProgressOrders || 0}
          icon={TrendingUp}
          accent="blue"
        />
        <StatCard
          title="Completed"
          value={s.completedOrders || 0}
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Cancelled / Expired"
          value={s.cancelledOrders || 0}
          icon={XCircle}
          accent="rose"
        />
        <StatCard
          title="Total Revenue"
          value={formatCurrency(s.totalRevenue)}
          subtitle={`Today: ${formatCurrency(s.todayRevenue)}`}
          icon={DollarSign}
          accent="emerald"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="font-bold text-slate-900 mb-4">Orders Per Day (Last 14 Days)</h2>
          <div className="h-72">
            {(charts.ordersPerDay || []).length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No recent order data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.ordersPerDay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="orders"
                    stroke="#2563eb"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="font-bold text-slate-900 mb-4">Revenue Per Month</h2>
          <div className="h-72">
            {(charts.revenuePerMonth || []).length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No completed revenue yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.revenuePerMonth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#10b981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="font-bold text-slate-900 mb-4">Orders by Electronics Item</h2>
          <div className="h-72">
            {(charts.ordersByItem || []).length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No item distribution data yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.ordersByItem}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    label
                  >
                    {charts.ordersByItem.map((_, index) => (
                      <Cell
                        key={index}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Top Technicians */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="font-bold text-slate-900 mb-4">Top Technicians</h2>
          {(charts.topTechnicians || []).length === 0 ? (
            <div className="h-60 flex items-center justify-center text-sm text-slate-400">
              No completed technician jobs yet
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {charts.topTechnicians.map((tech, idx) => (
                <div
                  key={tech._id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-brand-50 text-brand-700 font-bold text-xs flex items-center justify-center">
                      #{idx + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">
                        {tech.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {tech.completedJobs} completed jobs
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-emerald-700 text-sm">
                      {formatCurrency(tech.revenue)}
                    </p>
                    {tech.averageRating > 0 && (
                      <p className="inline-flex items-center gap-1 text-xs text-amber-600 font-semibold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {tech.averageRating}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
