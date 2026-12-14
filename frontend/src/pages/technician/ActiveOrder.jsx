import { useEffect, useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Phone,
  MapPin,
  CheckCircle2,
  Play,
  Navigation,
  Radio,
  Wrench,
  CreditCard,
  Send,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import MapView from '../../components/MapView';
import RazorpayUpiModal from '../../components/RazorpayUpiModal';
import {
  initiateRazorpayUpi,
  syncRazorpayPayment,
  getPendingUpi,
} from '../../utils/razorpay';
import { STATUS_STYLES, formatCurrency, formatDateTime } from '../../utils/helpers';

const ActiveOrder = () => {
  const { user, updateUserLocal } = useAuth();
  const { socket } = useSocket();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sharingLocation, setSharingLocation] = useState(false);
  const watchIdRef = useRef(null);

  const [completeForm, setCompleteForm] = useState({
    amount: '',
    paymentMethod: 'cash',
    serviceNotes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [razorpaySession, setRazorpaySession] = useState(null);
  const [completedUpiOrder, setCompletedUpiOrder] = useState(null);

  const loadActiveOrders = useCallback(async () => {
    try {
      const { data } = await api.get(
        '/technician/orders?status=accepted,reached,in_progress'
      );
      if (data.success) setOrders(data.data || []);
    } catch {
      toast.error('Failed to load active order');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActiveOrders();
  }, [loadActiveOrders]);

  useEffect(() => {
    const checkReturn = async () => {
      const pending = getPendingUpi();
      if (!pending?.orderId) return;
      const result = await syncRazorpayPayment(pending.orderId);
      if (result.paid && result.order) {
        toast.success('Razorpay UPI payment verified & service completed!');
        setSharingLocation(false);
        setCompleteForm({ amount: '', paymentMethod: 'cash', serviceNotes: '' });
        setCompletedUpiOrder(result.order);
        loadActiveOrders();
      }
    };
    const onResume = () => {
      if (document.visibilityState === 'visible') checkReturn();
    };
    window.addEventListener('focus', checkReturn);
    document.addEventListener('visibilitychange', onResume);
    return () => {
      window.removeEventListener('focus', checkReturn);
      document.removeEventListener('visibilitychange', onResume);
    };
  }, [loadActiveOrders]);

  const activeOrder = orders[0] || null;

  useEffect(() => {
    if (!sharingLocation || !activeOrder || !socket || !navigator.geolocation) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        socket.emit('technician_location', {
          orderId: activeOrder._id,
          lat,
          lng,
        });
        updateUserLocal({
          ...user,
          location: { type: 'Point', coordinates: [lng, lat] },
        });
      },
      () => {
        toast.error('Unable to read GPS location');
        setSharingLocation(false);
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [sharingLocation, activeOrder, socket]);

  const handleAction = async (endpoint, successMsg) => {
    if (!activeOrder) return;
    setSubmitting(true);
    try {
      await api.put(`/orders/${activeOrder._id}/${endpoint}`);
      toast.success(successMsg);
      loadActiveOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleComplete = async (e, collectLater = false) => {
    if (e?.preventDefault) e.preventDefault();
    if (!completeForm.amount || Number(completeForm.amount) <= 0) {
      toast.error('Please enter a valid final amount');
      return;
    }

    if (completeForm.paymentMethod === 'upi' && !collectLater) {
      setSubmitting(true);
      await initiateRazorpayUpi({
        orderId: activeOrder._id,
        amount: Number(completeForm.amount),
        serviceNotes: completeForm.serviceNotes,
        itemLabel: `${activeOrder.itemName} (${activeOrder.model})`,
        onDemoOpen: (session) => {
          setSubmitting(false);
          setRazorpaySession(session);
        },
        onSuccess: (updatedOrder) => {
          setSubmitting(false);
          toast.success('Razorpay UPI payment verified & service completed!');
          setSharingLocation(false);
          setCompleteForm({ amount: '', paymentMethod: 'cash', serviceNotes: '' });
          setCompletedUpiOrder(updatedOrder || null);
          loadActiveOrders();
        },
        onError: (msg) => {
          setSubmitting(false);
          if (msg && msg !== 'Payment cancelled') toast.error(msg);
        },
      });
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.put(`/orders/${activeOrder._id}/complete`, {
        amount: Number(completeForm.amount),
        paymentMethod: completeForm.paymentMethod,
        serviceNotes: completeForm.serviceNotes,
        collectLater,
      });
      toast.success(data.message || 'Service completed!');
      setSharingLocation(false);
      setCompleteForm({ amount: '', paymentMethod: 'cash', serviceNotes: '' });
      loadActiveOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete service');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="h-96 bg-white rounded-2xl border border-slate-200 animate-pulse" />
    );
  }

  if (!activeOrder) {
    if (completedUpiOrder) {
      return (
        <div className="max-w-xl mx-auto bg-white rounded-2xl border-2 border-emerald-500 p-8 text-center shadow-sm space-y-4">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h2 className="text-xl font-bold text-slate-900">
            Service Completed &amp; Paid via Razorpay UPI
          </h2>
          <p className="text-sm text-slate-600">
            {completedUpiOrder.itemName} — {completedUpiOrder.model}
          </p>
          <p className="text-2xl font-extrabold text-emerald-700">
            {formatCurrency(completedUpiOrder.amount)}
          </p>
          {completedUpiOrder.razorpayPaymentId && (
            <p className="text-xs font-mono text-slate-500">
              Razorpay Ref: {completedUpiOrder.razorpayPaymentId}
            </p>
          )}
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/technician/earnings"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
            >
              View Earnings
            </Link>
            <Link
              to="/technician/requests"
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
            >
              Next Request
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
        <Wrench className="w-10 h-10 text-slate-300 mx-auto" />
        <h2 className="mt-3 text-lg font-bold text-slate-900">No Active Job</h2>

        <p className="text-sm text-slate-500 mt-1">
          Check incoming requests to accept your next electronics repair job.
        </p>

        <Link
          to="/technician/requests"
          className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold"
        >
          Browse Incoming Requests
        </Link>

      </div>

    );
  }

  const statusInfo = STATUS_STYLES[activeOrder.status] || STATUS_STYLES.accepted;
  const custCoords = activeOrder.customerLocation?.coordinates
    ? [
        activeOrder.customerLocation.coordinates[1],
        activeOrder.customerLocation.coordinates[0],
      ]
    : null;
  const techCoords = user?.location?.coordinates
    ? [user.location.coordinates[1], user.location.coordinates[0]]
    : null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Active Service Job
          </h1>

          <p className="text-sm text-slate-500">
            Accepted {formatDateTime(activeOrder.acceptedAt)}
          </p>

        </div>

        <span
          className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${statusInfo.bg}`}
        >
          {statusInfo.label}
        </span>

      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Device &amp; Complaint
            </p>

            <h2 className="text-xl font-bold text-slate-900">
              {activeOrder.itemName} — {activeOrder.model}
            </h2>

            {activeOrder.specification && (
              <p className="text-sm text-slate-600">
                <span className="font-medium">Specs:</span>{' '}

                {activeOrder.specification}
              </p>

            )}
            <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
              {activeOrder.complaint}
            </p>

          </div>

          <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Customer Contact Details
            </p>

            <p className="text-lg font-bold text-slate-900">
              {activeOrder.user?.name || 'Customer'}
            </p>

            <div className="flex flex-wrap gap-2">
              <a
                href={`tel:${activeOrder.customerPhone}`}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-blue-200 text-sm font-semibold text-brand-700 hover:bg-blue-50"
              >
                <Phone className="w-4 h-4" />
                {activeOrder.customerPhone}
              </a>
              {activeOrder.alternatePhone && (
                <a
                  href={`tel:${activeOrder.alternatePhone}`}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-blue-200 text-xs font-semibold text-slate-700 hover:bg-blue-50"
                >
                  <Phone className="w-3.5 h-3.5" />
                  Alt: {activeOrder.alternatePhone}
                </a>
              )}
            </div>

            <p className="text-sm text-slate-700 flex items-start gap-2 pt-1">
              <MapPin className="w-4 h-4 text-brand-600 flex-shrink-0 mt-0.5" />
              <span>
                {activeOrder.customerAddress}
                {activeOrder.landmark ? ` (Landmark: ${activeOrder.landmark})` : ''}
              </span>
            </p>

            <div className="flex flex-wrap gap-2 pt-1 text-xs">
              {activeOrder.propertyType && (
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-blue-200 text-slate-700 font-medium capitalize">
                  {activeOrder.propertyType}
                </span>
              )}
              {activeOrder.preferredTimeSlot && (
                <span className="px-2.5 py-0.5 rounded-full bg-white border border-blue-200 text-slate-700 font-medium capitalize">
                  Slot: {activeOrder.preferredTimeSlot}
                </span>
              )}
            </div>

          </div>

        </div>

        {custCoords && (
          <div className="space-y-2 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-800">
                Customer Location &amp; Route
              </h3>

              <button
                type="button"
                onClick={() => setSharingLocation((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  sharingLocation
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                {sharingLocation ? 'Sharing Live GPS' : 'Share Live GPS'}
              </button>

            </div>

            <MapView
              customerCoords={custCoords}
              technicianCoords={techCoords}
              showNavigate
              heightClass="h-64"
            />
          </div>

        )}

        <div className="pt-4 border-t border-slate-100">
          {activeOrder.status === 'accepted' && (
            <button
              type="button"
              disabled={submitting}
              onClick={() =>
                handleAction('reached', 'Marked as reached customer location')
              }
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-sm"
            >
              <Navigation className="w-4 h-4" />
              Mark as Reached
            </button>

          )}

          {activeOrder.status === 'reached' && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleAction('start', 'Service started!')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold shadow-sm"
            >
              <Play className="w-4 h-4" />
              Start Service
            </button>

          )}

          {activeOrder.status === 'in_progress' && (
            <form
              onSubmit={handleComplete}
              className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-4"
            >
              <h3 className="font-bold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" />
                Complete Service &amp; Collect Payment
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-emerald-900 mb-1">
                    Final Amount Collected <span className="text-rose-600">*</span>

                  </label>

                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={completeForm.amount}
                    onChange={(e) =>
                      setCompleteForm({ ...completeForm, amount: e.target.value })
                    }
                    placeholder="e.g. 850"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-white outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-emerald-900 mb-1">
                    Payment Method <span className="text-rose-600">*</span>

                  </label>

                  <select
                    value={completeForm.paymentMethod}
                    onChange={(e) =>
                      setCompleteForm({
                        ...completeForm,
                        paymentMethod: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-white outline-none"
                  >
                    <option value="cash">Cash</option>

                    <option value="upi">UPI (Razorpay)</option>

                    <option value="card">Card</option>

                  </select>

                </div>

              </div>

              <div>
                <label className="block text-sm font-medium text-emerald-900 mb-1">
                  Service Notes (Parts replaced / warranty info)
                </label>

                <textarea
                  rows={2}
                  value={completeForm.serviceNotes}
                  onChange={(e) =>
                    setCompleteForm({
                      ...completeForm,
                      serviceNotes: e.target.value,
                    })
                  }
                  placeholder="Replaced cooling capacitor and tested airflow..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-300 bg-white outline-none"
                />
              </div>

              {completeForm.paymentMethod === 'upi' ? (
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold shadow-sm"
                  >
                    <CreditCard className="w-4 h-4" />
                    {submitting ? 'Opening Razorpay...' : 'Pay Now via Razorpay UPI'}
                  </button>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleComplete(null, true)}
                    className="flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold shadow-sm"
                  >
                    <Send className="w-4 h-4" />
                    Request Customer UPI Payment
                  </button>

                </div>

              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-sm"
                >
                  {submitting ? 'Completing...' : 'Complete Service'}
                </button>

              )}
            </form>

          )}
        </div>

      </div>

      <RazorpayUpiModal
        session={razorpaySession}
        onClose={() => setRazorpaySession(null)}
        onSuccess={(updatedOrder) => {
          setRazorpaySession(null);
          toast.success('Razorpay UPI payment verified & service completed!');
          setSharingLocation(false);
          setCompleteForm({ amount: '', paymentMethod: 'cash', serviceNotes: '' });
          setCompletedUpiOrder(updatedOrder || null);
          loadActiveOrders();
        }}
        onError={(msg) => toast.error(msg)}
      />

    </div>

  );
};

export default ActiveOrder;
