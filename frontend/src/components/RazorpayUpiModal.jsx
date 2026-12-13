import { useState } from 'react';
import { ShieldCheck, Smartphone, X, CheckCircle2 } from 'lucide-react';
import api from '../api/axios';
import { formatCurrency } from '../utils/helpers';

const UPI_APPS = [
  { id: 'gpay', label: 'Google Pay', suffix: '@okaxis' },
  { id: 'phonepe', label: 'PhonePe', suffix: '@ybl' },
  { id: 'paytm', label: 'Paytm', suffix: '@paytm' },
  { id: 'bhim', label: 'BHIM UPI', suffix: '@upi' },
];

/**
 * Razorpay UPI Sandbox Checkout Modal shown when RAZORPAY_KEY_ID is not yet
 * configured in backend/.env so UPI payments can be tested end-to-end immediately.
 */
const RazorpayUpiModal = ({ session, onClose, onSuccess, onError }) => {
  const [selectedApp, setSelectedApp] = useState('gpay');
  const [upiId, setUpiId] = useState('customer@okaxis');
  const [processing, setProcessing] = useState(false);

  if (!session) return null;

  const handleSelectApp = (app) => {
    setSelectedApp(app.id);
    const base = upiId.split('@')[0] || 'customer';
    setUpiId(`${base}${app.suffix}`);
  };

  const handleConfirmPayment = async (e) => {
    e.preventDefault();
    if (!upiId.includes('@')) {
      onError?.('Please enter a valid UPI ID (e.g. name@okaxis)');
      return;
    }
    setProcessing(true);
    try {
      const demoPaymentId = `pay_demo_${Math.random().toString(36).slice(2, 12)}`;
      const { data } = await api.post('/payments/razorpay/verify', {
        orderId: session.orderId,
        razorpay_order_id: session.razorpayOrderId,
        razorpay_payment_id: demoPaymentId,
        razorpay_signature: 'demo_verified',
        amount: session.payableAmount,
        serviceNotes: session.serviceNotes,
        upiId,
      });
      onSuccess?.(data.data);
    } catch (err) {
      onError?.(err.response?.data?.message || 'UPI payment verification failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
        {/* Razorpay Header */}
        <div className="bg-gradient-to-r from-blue-700 to-indigo-700 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center font-extrabold text-lg">
              R
            </div>
            <div>
              <p className="text-sm font-bold leading-tight">Razorpay UPI</p>
              <p className="text-[11px] text-blue-100">
                Test Sandbox • Asset Management
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15"
            aria-label="Close Razorpay modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConfirmPayment} className="p-5 space-y-5">
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <p className="text-xs text-slate-500">{session.itemLabel}</p>
              <p className="text-xs font-mono text-slate-400 mt-0.5">
                {session.razorpayOrderId}
              </p>
            </div>
            <p className="text-xl font-extrabold text-slate-900">
              {formatCurrency(session.payableAmount)}
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Choose UPI App
            </p>
            <div className="grid grid-cols-2 gap-2">
              {UPI_APPS.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => handleSelectApp(app)}
                  className={`px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition ${
                    selectedApp === app.id
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <Smartphone className="w-4 h-4 flex-shrink-0" />
                  {app.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Enter UPI ID / VPA
            </label>
            <input
              type="text"
              required
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="yourname@okaxis"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={processing}
            className="w-full min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            {processing
              ? 'Verifying UPI Payment...'
              : `Pay ${formatCurrency(session.payableAmount)} via UPI`}
          </button>

          <p className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Secured by Razorpay • Add RAZORPAY_KEY_ID in backend/.env for live keys
          </p>
        </form>
      </div>
    </div>
  );
};

export default RazorpayUpiModal;
