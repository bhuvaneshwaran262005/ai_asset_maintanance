import { useEffect, useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, Wrench, ArrowRight, Radio } from 'lucide-react';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import ItemCard from '../../components/ItemCard';
import { STATUS_STYLES, applyOrderEventToOrder } from '../../utils/helpers';

const UserDashboard = () => {
  const [items, setItems] = useState([]);
  const [activeOrder, setActiveOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const { lastOrderEvent, syncTick } = useSocket();

  const loadActiveOrder = useCallback(async () => {
    try {
      const { data } = await api.get('/orders/my');
      if (data.success) {
        const list = data.data || [];
        const active =
          list.find((o) =>
            ['pending', 'accepted', 'reached', 'in_progress'].includes(o.status)
          ) ||
          list.find((o) => o.status === 'completed' && !o.rating);
        setActiveOrder(active || null);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    Promise.all([
      api.get('/items').then((res) => {
        if (res.data.success) setItems(res.data.data || []);
      }),
      loadActiveOrder(),
    ]).finally(() => setLoading(false));
  }, [loadActiveOrder]);

  // 0ms optimistic update on Socket.io event + DB reconciliation
  useEffect(() => {
    if (!lastOrderEvent) return;
    setActiveOrder((prev) => applyOrderEventToOrder(prev, lastOrderEvent));
    loadActiveOrder();
  }, [lastOrderEvent, loadActiveOrder]);

  // Background safety-net sync
  useEffect(() => {
    if (syncTick > 0) {
      loadActiveOrder();
    }
  }, [syncTick, loadActiveOrder]);

  const filtered = items.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase().trim())
  );

  const activeStatusInfo = activeOrder
    ? STATUS_STYLES[activeOrder.status] || STATUS_STYLES.pending
    : null;

  return (
    <div className="space-y-6">
      {/* Live Active Booking Banner (updates instantly via Socket.io) */}
      {activeOrder && (
        <div className="bg-white rounded-2xl border-2 border-brand-500 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Radio className="w-4 h-4 text-brand-600 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-brand-700">
                Live Booking Update
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${activeStatusInfo.bg}`}
              >
                {activeStatusInfo.label}
              </span>
            </div>
            <p className="font-bold text-slate-900">
              {activeOrder.itemName} — {activeOrder.model}
            </p>
            <p className="text-xs text-slate-600">
              {activeOrder.status === 'completed'
                ? 'Service completed! Tap below to view invoice and rate the technician.'
                : activeOrder.technician
                ? `Assigned to ${activeOrder.technician.name} (${activeOrder.technician.phone})`
                : 'Searching for nearby verified technicians...'}
            </p>
          </div>
          <Link
            to={`/orders/${activeOrder._id}`}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm"
          >
            {activeOrder.status === 'completed' ? 'Invoice & Review' : 'Track Live'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Book Electronics Service
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Select an appliance or device below to request a nearby verified technician.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search device (e.g. AC, Laptop)..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:ring-2 focus:ring-brand-500 outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-48 rounded-2xl bg-white border border-slate-200 p-5 animate-pulse"
            >
              <div className="w-12 h-12 rounded-xl bg-slate-200" />
              <div className="mt-4 h-5 w-2/3 bg-slate-200 rounded" />
              <div className="mt-2 h-4 w-full bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Wrench className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="mt-3 font-semibold text-slate-800">
            No matching service items found
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Try clearing your search filter or check back later.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((item) => (
            <ItemCard
              key={item._id}
              item={item}
              onSelect={(chosen) => navigate(`/book/${chosen._id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
