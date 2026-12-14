import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  DollarSign,
  CheckCircle2,
  Star,
  BellRing,
  Power,
  ArrowRight,
  Wrench,
  Volume2,
  Clock,
  Phone,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import StatCard from '../../components/StatCard';
import SwiggyOrderCard from '../../components/SwiggyOrderCard';
import { formatCurrency, formatDateTime, STATUS_STYLES } from '../../utils/helpers';

const TechnicianDashboard = () => {
  const { user, updateUserLocal } = useAuth();
  const {
    incomingRequests,
    removeIncomingRequest,
    lastOrderEvent,
    soundReady,
    testNotificationSound,
  } = useSocket();
  const navigate = useNavigate();

  const [earnings, setEarnings] = useState({
    today: 0,
    month: 0,
    completedCount: 0,
    pendingAmount: 0,
    pendingCount: 0,
    pendingTransactions: [],
  });
  const [showPendingModal, setShowPendingModal] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);
  const [toggling, setToggling] = useState(false);
  const [busyOrderId, setBusyOrderId] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [earnRes, ordRes] = await Promise.all([
        api.get('/technician/earnings'),
        api.get('/technician/orders?status=accepted,reached,in_progress'),
      ]);
      if (earnRes.data.success) setEarnings(earnRes.data.data);
      if (ordRes.data.success) setActiveOrder(ordRes.data.data?.[0] || null);
    } catch {

    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (lastOrderEvent) {
      loadData();
      if (lastOrderEvent.type === 'new_order') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }, [lastOrderEvent, loadData]);

  const handleToggleAvailability = async () => {
    setToggling(true);
    try {
      const { data } = await api.put('/technician/availability', {
        isAvailable: !user.isAvailable,
      });
      updateUserLocal(data.data);
      toast.success(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update availability');
    } finally {
      setToggling(false);
    }
  };

  const handleAcceptOrder = async (orderId) => {
    setBusyOrderId(orderId);
    try {
      const { data } = await api.put(`/orders/${orderId}/accept`);
      removeIncomingRequest(orderId);
      toast.success(data.message || 'Order accepted!');
      navigate('/technician/active');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Order already taken');
      removeIncomingRequest(orderId);
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleRejectOrder = async (orderId) => {
    setBusyOrderId(orderId);
    try {
      await api.put(`/orders/${orderId}/reject`);
      removeIncomingRequest(orderId);
      toast('Request cancelled');
    } catch {
      toast.error('Failed to cancel request');
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Technician Workspace
          </h1>

          <p className="text-sm text-slate-500 mt-0.5">
            Skills:{' '}
            {(user?.serviceItems || []).map((i) => i.name).join(', ') || 'None set'}
          </p>

        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              testNotificationSound();
              toast.success('Notification sound enabled & tested!');
            }}
            className={`inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold border transition ${
              soundReady
                ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100 animate-pulse'
            }`}
          >
            <Volume2 className="w-4 h-4" />
            {soundReady ? 'Sound Active (Test)' : 'Enable Alert Sound'}
          </button>

          <button
            type="button"
            disabled={toggling}
            onClick={handleToggleAvailability}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold transition shadow-sm ${
              user?.isAvailable
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                : 'bg-slate-200 hover:bg-slate-300 text-slate-700'
            }`}
          >
            <Power className="w-4 h-4" />
            {user?.isAvailable ? 'Online & Available' : 'Offline (Unavailable)'}
          </button>

        </div>

      </div>

      {incomingRequests.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <BellRing className="w-5 h-5 text-emerald-600 animate-bounce" />
              Live Incoming Requests ({incomingRequests.length})
            </h2>

            <Link
              to="/technician/requests"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              Open Full Queue <ArrowRight className="w-3.5 h-3.5" />
            </Link>

          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {incomingRequests.map((reqItem) => (
              <SwiggyOrderCard
                key={reqItem._id}
                request={reqItem}
                onAccept={handleAcceptOrder}
                onReject={handleRejectOrder}
                busy={busyOrderId === reqItem._id}
              />

            ))}
          </div>

        </div>

      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Today's Earnings"
          value={formatCurrency(earnings.today)}
          icon={DollarSign}
          accent="emerald"
        />
        <StatCard
          title="This Month"
          value={formatCurrency(earnings.month)}
          icon={DollarSign}
          accent="blue"
        />
        <StatCard
          title="Pending Amount"
          value={formatCurrency(earnings.pendingAmount)}
          subtitle={`${earnings.pendingCount || 0} customer(s) • Tap to view`}
          icon={Clock}
          accent="rose"
          onClick={() => setShowPendingModal(true)}
        />
        <StatCard
          title="Completed Jobs"
          value={earnings.completedCount}
          icon={CheckCircle2}
          accent="indigo"
        />
        <StatCard
          title="Average Rating"
          value={
            user?.averageRating > 0
              ? `${user.averageRating} / 5 (${user.totalRatings})`
              : 'No ratings yet'
          }
          icon={Star}
          accent="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <BellRing className="w-5 h-5 text-brand-600" />
              Incoming Requests ({incomingRequests.length})
            </h2>

            <Link
              to="/technician/requests"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>

          </div>

          {incomingRequests.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Listening live for nearby repair orders. New requests appear instantly above without refreshing.
            </p>

          ) : (
            <p className="text-sm text-emerald-700 font-medium py-4 text-center">
              {incomingRequests.length} live request(s) ready above — tap OK to accept or Reject to dismiss!
            </p>

          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-slate-900 flex items-center gap-2">
              <Wrench className="w-5 h-5 text-emerald-600" />
              Current Active Job
            </h2>

            <Link
              to="/technician/active"
              className="text-xs font-semibold text-brand-600 hover:text-brand-700 inline-flex items-center gap-1"
            >
              Manage <ArrowRight className="w-3.5 h-3.5" />
            </Link>

          </div>

          {!activeOrder ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              You have no active job in progress. Accept a request to get started.
            </p>

          ) : (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">
                  {activeOrder.itemName} — {activeOrder.model}
                </span>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                    (STATUS_STYLES[activeOrder.status] || STATUS_STYLES.accepted).bg
                  }`}
                >
                  {(STATUS_STYLES[activeOrder.status] || STATUS_STYLES.accepted).label}
                </span>

              </div>

              <p className="text-sm text-slate-700">
                Customer: <span className="font-medium">{activeOrder.user?.name}</span>

              </p>

              <p className="text-xs text-slate-600">{activeOrder.customerAddress}</p>

              <Link
                to="/technician/active"
                className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
              >
                Open Active Job Workspace <ArrowRight className="w-3.5 h-3.5" />
              </Link>

            </div>

          )}
        </div>

      </div>

      {showPendingModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900">
                  Pending Customer Payments ({earnings.pendingCount || 0})
                </h3>
                <p className="text-xs text-slate-500">
                  Total Pending: {formatCurrency(earnings.pendingAmount)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPendingModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto divide-y divide-slate-100 flex-1">
              {(earnings.pendingTransactions || []).length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No pending customer payments!
                </p>
              ) : (
                earnings.pendingTransactions.map((tx) => {
                  const phone = tx.customerPhone || tx.user?.phone;
                  return (
                    <div
                      key={tx._id}
                      className="py-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <p className="font-bold text-slate-900 text-sm">
                          {tx.user?.name || 'Customer'}
                        </p>
                        <p className="text-xs text-slate-600">
                          {tx.itemName} — {tx.model}
                        </p>
                        {tx.customerAddress && (
                          <p className="text-xs text-slate-500">{tx.customerAddress}</p>
                        )}
                        <p className="text-[11px] text-slate-400">
                          Completed {formatDateTime(tx.completedAt)}
                        </p>
                      </div>
                      <div className="text-right space-y-1.5 flex-shrink-0">
                        <p className="font-bold text-rose-700 text-sm">
                          {formatCurrency(tx.amount)}
                        </p>
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
                          Pending
                        </span>
                        {phone && (
                          <div>
                            <a
                              href={`tel:${phone}`}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              {phone}
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex justify-end">
              <Link
                to="/technician/earnings?tab=pending"
                onClick={() => setShowPendingModal(false)}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
              >
                Open in Earnings Page
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>

  );
};

export default TechnicianDashboard;
