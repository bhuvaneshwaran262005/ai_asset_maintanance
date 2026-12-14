import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CreditCard,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
} from 'lucide-react';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import StatCard from '../../components/StatCard';
import RazorpayUpiModal from '../../components/RazorpayUpiModal';
import {
  initiateRazorpayUpi,
  syncRazorpayPayment,
  getPendingUpi,
} from '../../utils/razorpay';
import {
  formatCurrency,
  formatDateTime,
  getPaymentStatusLabel,
} from '../../utils/helpers';

const Payments = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { lastOrderEvent, syncTick } = useSocket();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingOrderId, setPayingOrderId] = useState(null);
  const [razorpaySession, setRazorpaySession] = useState(null);

  const loadPayments = useCallback(async () => {
    try {
      const { data } = await api.get('/orders/my');
      if (data.success) {
        const completed = (data.data || []).filter(
          (o) => o.status === 'completed' || o.amount > 0
        );
        setOrders(completed);
      }
    } catch {
      toast.error('Failed to load payment history');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const checkPendingUpiReturn = useCallback(async () => {
    const paymentQuery = searchParams.get('payment');
    if (paymentQuery === 'failed') {
      toast.error('Razorpay UPI payment was not completed.');
      setSearchParams({}, { replace: true });
      return;
    }

    const pending = getPendingUpi();
    if (!pending?.orderId && paymentQuery !== 'success') return;

    if (pending?.orderId) {
      const result = await syncRazorpayPayment(pending.orderId);
      if (result.paid) {
        toast.success('Razorpay UPI payment successful! Payments updated.');
        loadPayments();
      }
    } else if (paymentQuery === 'success') {
      toast.success('Razorpay UPI payment confirmed!');
      loadPayments();
    }

    if (paymentQuery) {
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, loadPayments]);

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
    if (lastOrderEvent || syncTick > 0) loadPayments();
  }, [lastOrderEvent, syncTick, loadPayments]);

  const paidOrders = orders.filter((o) => o.paymentStatus === 'paid');
  const unpaidOrders = orders.filter((o) => o.paymentStatus === 'unpaid');
  const totalSpent = paidOrders.reduce((sum, o) => sum + (o.amount || 0), 0);
  const pendingDue = unpaidOrders.reduce((sum, o) => sum + (o.amount || 0), 0);

  const handlePayNow = async (order) => {
    setPayingOrderId(order._id);
    await initiateRazorpayUpi({
      orderId: order._id,
      amount: order.amount,
      itemLabel: `${order.itemName} — ${order.model}`,
      onDemoOpen: (session) => {
        setPayingOrderId(null);
        setRazorpaySession(session);
      },
      onSuccess: () => {
        setPayingOrderId(null);
        toast.success('UPI payment completed via Razorpay!');
        loadPayments();
      },
      onError: (msg) => {
        setPayingOrderId(null);
        if (msg && msg !== 'Payment cancelled') toast.error(msg);
      },
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Payments &amp; Invoices
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          View completed service bills, pay pending Razorpay UPI invoices, and print receipts.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Paid"
          value={formatCurrency(totalSpent)}
          icon={DollarSign}
          accent="emerald"
        />
        <StatCard
          title="Paid Invoices"
          value={paidOrders.length}
          icon={CheckCircle2}
          accent="blue"
        />
        <StatCard
          title="Payment Pending"
          value={formatCurrency(pendingDue)}
          subtitle={`${unpaidOrders.length} pending invoice(s)`}
          icon={Clock}
          accent="amber"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="md:hidden divide-y divide-slate-100">
          {loading ? (
            <p className="p-6 text-center text-sm text-slate-400">
              Loading payments...
            </p>
          ) : orders.length === 0 ? (
            <p className="p-6 text-center text-sm text-slate-400">
              No service invoices yet.
            </p>
          ) : (
            orders.map((ord) => (
              <div key={ord._id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">
                      {ord.itemName} — {ord.model}
                    </p>
                    <p className="text-xs text-slate-500">
                      {formatDateTime(ord.completedAt || ord.createdAt)}
                    </p>
                    {ord.razorpayPaymentId && (
                      <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                        Ref: {ord.razorpayPaymentId}
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900">
                      {formatCurrency(ord.amount)}
                    </p>
                    <span
                      className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                        ord.paymentStatus === 'paid'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {getPaymentStatusLabel(ord.paymentStatus)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  {ord.paymentStatus === 'unpaid' && (
                    <button
                      type="button"
                      disabled={payingOrderId === ord._id}
                      onClick={() => handlePayNow(ord)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      Pay UPI
                    </button>
                  )}
                  <Link
                    to={`/orders/${ord._id}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Invoice
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Device</th>
                <th className="px-4 py-3">Technician</th>
                <th className="px-4 py-3">Method &amp; Ref</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-400">
                    Loading payments...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-400">
                    No service invoices yet.
                  </td>
                </tr>
              ) : (
                orders.map((ord) => (
                  <tr key={ord._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {ord.itemName} ({ord.model})
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {ord.technician?.name || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <p className="uppercase text-xs font-semibold text-slate-700">
                        {ord.paymentMethod === 'upi'
                          ? 'Razorpay UPI'
                          : ord.paymentMethod || '—'}
                      </p>
                      {ord.razorpayPaymentId && (
                        <p className="text-[11px] font-mono text-slate-400">
                          {ord.razorpayPaymentId}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                          ord.paymentStatus === 'paid'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {getPaymentStatusLabel(ord.paymentStatus)}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {formatCurrency(ord.amount)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDateTime(ord.completedAt || ord.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      {ord.paymentStatus === 'unpaid' && (
                        <button
                          type="button"
                          disabled={payingOrderId === ord._id}
                          onClick={() => handlePayNow(ord)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          Pay UPI
                        </button>
                      )}
                      <Link
                        to={`/orders/${ord._id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-700"
                      >
                        Invoice
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <RazorpayUpiModal
        session={razorpaySession}
        onClose={() => setRazorpaySession(null)}
        onSuccess={() => {
          setRazorpaySession(null);
          toast.success('UPI payment completed via Razorpay!');
          loadPayments();
        }}
        onError={(msg) => toast.error(msg)}
      />
    </div>
  );
};

export default Payments;
