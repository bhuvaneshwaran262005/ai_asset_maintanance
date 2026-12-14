import { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Phone,
  Star,
  Printer,
  CheckCircle2,
  Clock,
  MapPin,
  CreditCard,
} from 'lucide-react';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import MapView from '../../components/MapView';
import RazorpayUpiModal from '../../components/RazorpayUpiModal';
import {
  initiateRazorpayUpi,
  syncRazorpayPayment,
  getPendingUpi,
} from '../../utils/razorpay';
import {
  STATUS_STYLES,
  formatCurrency,
  formatDateTime,
  applyOrderEventToOrder,
  getPaymentStatusLabel,
} from '../../utils/helpers';

const OrderDetail = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { socket, lastOrderEvent, syncTick } = useSocket();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [liveTechCoords, setLiveTechCoords] = useState(null);

  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [payingUpi, setPayingUpi] = useState(false);
  const [razorpaySession, setRazorpaySession] = useState(null);

  const fetchOrder = useCallback(async () => {
    try {
      const { data } = await api.get(`/orders/${id}`);
      if (data.success) {
        setOrder(data.data);
        const techLoc = data.data.technician?.location?.coordinates;
        if (techLoc && techLoc.length === 2 && (techLoc[0] !== 0 || techLoc[1] !== 0)) {
          setLiveTechCoords([techLoc[1], techLoc[0]]);
        }
      }
    } catch {
      toast.error('Failed to load order details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const checkPendingUpiReturn = useCallback(async () => {
    const paymentQuery = searchParams.get('payment');
    const pending = getPendingUpi();
    const shouldSync =
      paymentQuery === 'success' ||
      pending?.orderId === id ||
      (order?.paymentStatus === 'unpaid' && Boolean(order?.razorpayOrderId));

    if (paymentQuery === 'failed') {
      toast.error('Razorpay UPI payment was not completed.');
      setSearchParams({}, { replace: true });
      return;
    }

    if (!shouldSync) return;

    const result = await syncRazorpayPayment(id);
    if (result.paid && result.order) {
      setOrder(result.order);
      toast.success('Razorpay UPI payment successful! Order updated.');
      if (paymentQuery) {
        setSearchParams({}, { replace: true });
      }
    } else if (paymentQuery === 'success') {
      await fetchOrder();
      setSearchParams({}, { replace: true });
    }
  }, [id, order?.paymentStatus, order?.razorpayOrderId, searchParams, setSearchParams, fetchOrder]);

  useEffect(() => {
    checkPendingUpiReturn();
  }, [checkPendingUpiReturn]);

  useEffect(() => {
    const onResume = () => {
      if (document.visibilityState === 'visible') {
        checkPendingUpiReturn();
      }
    };
    window.addEventListener('focus', checkPendingUpiReturn);
    document.addEventListener('visibilitychange', onResume);
    return () => {
      window.removeEventListener('focus', checkPendingUpiReturn);
      document.removeEventListener('visibilitychange', onResume);
    };
  }, [checkPendingUpiReturn]);

  useEffect(() => {
    if (lastOrderEvent?.payload?.orderId === id) {
      setOrder((prev) => applyOrderEventToOrder(prev, lastOrderEvent));
      const techLoc = lastOrderEvent.payload?.technician?.location?.coordinates;
      if (techLoc && techLoc.length === 2 && (techLoc[0] !== 0 || techLoc[1] !== 0)) {
        setLiveTechCoords([techLoc[1], techLoc[0]]);
      }
      fetchOrder();
    }
  }, [lastOrderEvent, id, fetchOrder]);

  useEffect(() => {
    if (
      syncTick > 0 &&
      order &&
      ['pending', 'accepted', 'reached', 'in_progress'].includes(order.status)
    ) {
      fetchOrder();
    }
  }, [syncTick, order?.status, fetchOrder]);

  useEffect(() => {
    if (!socket) return;

    const handleStatus = (payload) => {
      if (payload.orderId === id) fetchOrder();
    };
    const handleLocation = (payload) => {
      if (payload.orderId === id) {
        setLiveTechCoords([payload.lat, payload.lng]);
      }
    };

    socket.on('order_accepted', handleStatus);
    socket.on('order_status_updated', handleStatus);
    socket.on('order_expired', handleStatus);
    socket.on('technician_location_update', handleLocation);

    return () => {
      socket.off('order_accepted', handleStatus);
      socket.off('order_status_updated', handleStatus);
      socket.off('order_expired', handleStatus);
      socket.off('technician_location_update', handleLocation);
    };
  }, [socket, id, fetchOrder]);

  const handleCancel = async () => {
    try {
      await api.put(`/orders/${id}/cancel`);
      toast.success('Order cancelled');
      fetchOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cancel failed');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const { data } = await api.post(`/orders/${id}/review`, {
        rating,
        review,
      });
      toast.success(data.message);
      fetchOrder();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handlePayWithRazorpayUpi = async () => {
    if (!order) return;
    setPayingUpi(true);
    await initiateRazorpayUpi({
      orderId: order._id,
      amount: order.amount,
      itemLabel: `${order.itemName} — ${order.model}`,
      onDemoOpen: (session) => {
        setPayingUpi(false);
        setRazorpaySession(session);
      },
      onSuccess: (updatedOrder) => {
        setPayingUpi(false);
        setOrder(updatedOrder);
        toast.success('UPI payment completed via Razorpay!');
        fetchOrder();
      },
      onError: (msg) => {
        setPayingUpi(false);
        if (msg && msg !== 'Payment cancelled') toast.error(msg);
      },
    });
  };

  if (loading) {
    return (
      <div className="h-96 bg-white rounded-2xl border border-slate-200 animate-pulse" />
    );
  }

  if (!order) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
        <p className="text-slate-700 font-medium">Order not found.</p>

      </div>

    );
  }

  const statusInfo = STATUS_STYLES[order.status] || STATUS_STYLES.pending;
  const custCoords = order.customerLocation?.coordinates
    ? [order.customerLocation.coordinates[1], order.customerLocation.coordinates[0]]
    : null;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="no-print flex items-center justify-between">
        <Link
          to="/my-orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to My Orders
        </Link>

        <div className="flex items-center gap-2">
          {order.status === 'pending' && (
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100"
            >
              Cancel Request
            </button>

          )}
          {order.status === 'completed' && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50"
            >
              <Printer className="w-4 h-4" />
              Print Invoice
            </button>

          )}
        </div>

      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Service Order #{order._id.slice(-8).toUpperCase()}
            </p>

            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              {order.itemName} — {order.model}
            </h1>

            <p className="text-xs text-slate-500 mt-1">
              Booked on {formatDateTime(order.createdAt)}
            </p>

          </div>

          <span
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${statusInfo.bg}`}
          >
            {statusInfo.label}
          </span>

        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          <div className="space-y-2">
            <h3 className="font-semibold text-slate-800">Device &amp; Issue</h3>

            {order.specification && (
              <p className="text-slate-600">
                <span className="font-medium text-slate-700">Specs:</span>{' '}

                {order.specification}
              </p>

            )}
            <p className="text-slate-600">
              <span className="font-medium text-slate-700">Complaint:</span>{' '}

              {order.complaint}
            </p>

            <p className="text-slate-600 flex items-start gap-1.5 pt-1">
              <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
              <span>
                {order.customerAddress}
                {order.landmark ? ` (Landmark: ${order.landmark})` : ''} • {order.customerPhone}
                {order.alternatePhone ? ` / ${order.alternatePhone}` : ''}
              </span>
            </p>
            {(order.propertyType || order.preferredTimeSlot) && (
              <div className="flex flex-wrap gap-2 pt-1 text-xs">
                {order.propertyType && (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium capitalize">
                    {order.propertyType}
                  </span>
                )}
                {order.preferredTimeSlot && (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium capitalize">
                    Visit Slot: {order.preferredTimeSlot}
                  </span>
                )}
              </div>
            )}

          </div>

          {order.technician ? (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <h3 className="font-semibold text-slate-800">Assigned Technician</h3>

              <p className="text-base font-bold text-slate-900">
                {order.technician.name}
              </p>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                <span>{order.technician.experience || 0} yrs experience</span>

                {order.technician.averageRating > 0 && (
                  <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {order.technician.averageRating} ({order.technician.totalRatings})
                  </span>

                )}
              </div>

              {order.technician.bio && (
                <p className="text-xs text-slate-500">{order.technician.bio}</p>

              )}
              <a
                href={`tel:${order.technician.phone}`}
                className="inline-flex items-center gap-1.5 mt-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
              >
                <Phone className="w-4 h-4" />
                {order.technician.phone}
              </a>

            </div>

          ) : (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3">
              <Clock className="w-5 h-5 text-amber-600 flex-shrink-0" />
              <p className="text-sm text-amber-900">
                {order.status === 'pending'
                  ? 'Waiting for a nearby technician to accept your request...'
                  : 'No technician assigned to this order.'}
              </p>

            </div>

          )}
        </div>

        {custCoords &&
          ['accepted', 'reached', 'in_progress'].includes(order.status) && (
            <div className="no-print space-y-2">
              <h3 className="text-sm font-semibold text-slate-800">
                Live Technician Location
              </h3>

              <MapView
                customerCoords={custCoords}
                technicianCoords={liveTechCoords}
                heightClass="h-64"
              />
            </div>

          )}

        {order.status === 'completed' && (
          <div
            className={`p-5 rounded-2xl border space-y-3 ${
              order.paymentStatus === 'paid'
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-amber-50 border-amber-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                className={`font-bold ${
                  order.paymentStatus === 'paid'
                    ? 'text-emerald-900'
                    : 'text-amber-900'
                }`}
              >
                Payment &amp; Invoice
              </h3>

              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold text-white uppercase ${
                  order.paymentStatus === 'paid' ? 'bg-emerald-600' : 'bg-amber-600'
                }`}
              >
                {getPaymentStatusLabel(order.paymentStatus)}
              </span>

            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm pt-1">
              <div>
                <p className="text-xs text-slate-600">Total Amount</p>

                <p className="text-xl font-bold text-slate-900">
                  {formatCurrency(order.amount)}
                </p>

              </div>

              <div>
                <p className="text-xs text-slate-600">Payment Method</p>

                <p className="font-semibold text-slate-900 uppercase">
                  {order.paymentMethod === 'upi'
                    ? 'Razorpay UPI'
                    : order.paymentMethod || 'N/A'}
                </p>

              </div>

              <div>
                <p className="text-xs text-slate-600">Completed At</p>

                <p className="font-semibold text-slate-900">
                  {formatDateTime(order.completedAt)}
                </p>

              </div>

            </div>

            {order.razorpayPaymentId && (
              <p className="text-xs font-mono text-emerald-800">
                Razorpay Ref: {order.razorpayPaymentId}
              </p>

            )}
            {order.serviceNotes && (
              <p className="text-sm text-slate-800 pt-2 border-t border-slate-200/70">
                <span className="font-semibold">Service Notes:</span>{' '}

                {order.serviceNotes}
              </p>

            )}
            {order.paymentStatus === 'unpaid' && (
              <div className="no-print pt-2">
                <button
                  type="button"
                  disabled={payingUpi}
                  onClick={handlePayWithRazorpayUpi}
                  className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-sm shadow-sm transition"
                >
                  <CreditCard className="w-4 h-4" />
                  {payingUpi
                    ? 'Starting Razorpay UPI...'
                    : `Pay ${formatCurrency(order.amount)} via Razorpay UPI`}
                </button>

              </div>

            )}
          </div>

        )}

        <div>
          <h3 className="text-sm font-semibold text-slate-800 mb-3">
            Order Timeline
          </h3>

          <div className="space-y-3">
            {(order.statusHistory || []).map((entry, idx) => (
              <div key={idx} className="flex items-center gap-3 text-sm">
                <CheckCircle2 className="w-4 h-4 text-brand-600 flex-shrink-0" />
                <span className="font-medium text-slate-800 capitalize w-32">
                  {entry.status.replace('_', ' ')}
                </span>

                <span className="text-slate-500 text-xs">
                  {formatDateTime(entry.at)}
                </span>

              </div>

            ))}
          </div>

        </div>

      </div>

      {order.status === 'completed' && (
        <div className="no-print bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          {order.rating ? (
            <div>
              <h3 className="font-bold text-slate-900">Your Review</h3>

              <div className="flex items-center gap-1 mt-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    className={`w-5 h-5 ${
                      s <= order.rating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />

                ))}
              </div>

              {order.review && (
                <p className="text-sm text-slate-600 mt-2">{order.review}</p>

              )}
            </div>

          ) : (
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <h3 className="font-bold text-slate-900">Rate &amp; Review Service</h3>

              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    className="p-1"
                  >
                    <Star
                      className={`w-7 h-7 transition ${
                        s <= rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300 hover:text-amber-300'
                      }`}
                    />

                  </button>

                ))}
              </div>

              <textarea
                rows={3}
                value={review}
                onChange={(e) => setReview(e.target.value)}
                placeholder="Share your experience with the technician..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-brand-500"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>

            </form>

          )}
        </div>

      )}
      <RazorpayUpiModal
        session={razorpaySession}
        onClose={() => setRazorpaySession(null)}
        onSuccess={(updatedOrder) => {
          setRazorpaySession(null);
          setOrder(updatedOrder);
          toast.success('UPI payment completed via Razorpay!');
          fetchOrder();
        }}
        onError={(msg) => toast.error(msg)}
      />

    </div>

  );
};

export default OrderDetail;
