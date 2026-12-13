import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ClipboardList } from 'lucide-react';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import OrderCard from '../../components/OrderCard';
import { applyOrderEventToOrder } from '../../utils/helpers';

const MyOrders = () => {
  const { socket, lastOrderEvent, syncTick } = useSocket();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');

  const loadOrders = useCallback(async () => {
    try {
      const { data } = await api.get('/orders/my');
      if (data.success) setOrders(data.data || []);
    } catch {
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (!lastOrderEvent) return;
    setOrders((prev) =>
      prev.map((ord) => applyOrderEventToOrder(ord, lastOrderEvent))
    );
    loadOrders();
  }, [lastOrderEvent, loadOrders]);

  useEffect(() => {
    if (syncTick > 0) loadOrders();
  }, [syncTick, loadOrders]);

  // Real-time status updates via Socket.io
  useEffect(() => {
    if (!socket) return;
    const refresh = () => loadOrders();
    socket.on('order_accepted', refresh);
    socket.on('order_status_updated', refresh);
    socket.on('order_expired', refresh);
    return () => {
      socket.off('order_accepted', refresh);
      socket.off('order_status_updated', refresh);
      socket.off('order_expired', refresh);
    };
  }, [socket, loadOrders]);

  const handleCancel = async (orderId) => {
    try {
      const { data } = await api.put(`/orders/${orderId}/cancel`);
      toast.success(data.message);
      loadOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to cancel order');
    }
  };

  const filtered =
    filterStatus === 'all'
      ? orders
      : orders.filter((o) => o.status === filterStatus);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Orders</h1>
          <p className="text-sm text-slate-500 mt-1">
            Track live technician status, invoices, and reviews.
          </p>
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="accepted">Accepted</option>
          <option value="reached">Technician Reached</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="h-36 rounded-2xl bg-white border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <ClipboardList className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="mt-3 font-semibold text-slate-800">No orders found</h3>
          <p className="text-sm text-slate-500 mt-1">
            Need a repair? Head to the dashboard to book a technician.
          </p>
          <Link
            to="/dashboard"
            className="inline-block mt-4 px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-semibold"
          >
            Book a Service
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => (
            <OrderCard
              key={order._id}
              order={order}
              linkTo={`/orders/${order._id}`}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default MyOrders;
