import api, { resolveApiBaseUrl } from '../api/axios';

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';
const PENDING_UPI_KEY = 'am_pending_upi';

export const savePendingUpi = (orderId) => {
  try {
    sessionStorage.setItem(
      PENDING_UPI_KEY,
      JSON.stringify({ orderId, at: Date.now() })
    );
  } catch {
  }
};

export const getPendingUpi = () => {
  try {
    const raw = sessionStorage.getItem(PENDING_UPI_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Date.now() - (parsed.at || 0) > 30 * 60 * 1000) {
      sessionStorage.removeItem(PENDING_UPI_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const clearPendingUpi = () => {
  try {
    sessionStorage.removeItem(PENDING_UPI_KEY);
  } catch {
  }
};

export const syncRazorpayPayment = async (orderId) => {
  if (!orderId) return { paid: false, order: null };
  try {
    const { data } = await api.post(`/payments/razorpay/sync/${orderId}`);
    if (data.success && data.data?.paid) {
      clearPendingUpi();
      return data.data;
    }
    return data.data || { paid: false, order: null };
  } catch {
    return { paid: false, order: null };
  }
};

export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') return resolve(false);
    if (window.Razorpay) return resolve(true);

    const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const buildCallbackUrl = (orderId) => {
  if (typeof window === 'undefined') return undefined;
  const apiBase = resolveApiBaseUrl();
  const fullApiBase = apiBase.startsWith('http')
    ? apiBase
    : `${window.location.origin}${apiBase}`;
  const returnTo = encodeURIComponent(window.location.pathname);
  const clientOrigin = encodeURIComponent(window.location.origin);
  return `${fullApiBase}/payments/razorpay/callback?orderId=${orderId}&returnTo=${returnTo}&clientOrigin=${clientOrigin}`;
};

export const initiateRazorpayUpi = async ({
  orderId,
  amount,
  serviceNotes = '',
  itemLabel = 'Electronics Repair Service',
  onDemoOpen,
  onSuccess,
  onError,
}) => {
  try {
    const { data } = await api.post('/payments/razorpay/create-order', {
      orderId,
      amount,
      serviceNotes,
    });

    const orderPayload = data.data;
    if (orderPayload.mode === 'demo') {
      onDemoOpen({
        ...orderPayload,
        orderId,
        payableAmount: amount || orderPayload.amount / 100,
        serviceNotes,
        itemLabel,
      });
      return;
    }

    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      throw new Error('Failed to load Razorpay Checkout SDK');
    }

    savePendingUpi(orderId);

    const options = {
      key: orderPayload.keyId,
      amount: orderPayload.amount,
      currency: orderPayload.currency || 'INR',
      name: 'Asset Management',
      description: itemLabel,
      order_id: orderPayload.razorpayOrderId,
      callback_url: buildCallbackUrl(orderId),
      prefill: {
        name: orderPayload.customer?.name || '',
        email: orderPayload.customer?.email || '',
        contact: orderPayload.customer?.contact || '',
      },
      config: {
        display: {
          blocks: {
            upi: {
              name: 'Pay via UPI',
              instruments: [{ method: 'upi' }],
            },
          },
          sequence: ['block.upi'],
          preferences: {
            show_default_blocks: true,
          },
        },
      },
      theme: {
        color: '#2563eb',
      },
      handler: async (response) => {
        try {
          const verifyRes = await api.post('/payments/razorpay/verify', {
            orderId,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            amount,
            serviceNotes,
          });
          clearPendingUpi();
          onSuccess?.(verifyRes.data.data);
        } catch (err) {
          onError?.(
            err.response?.data?.message || 'Payment verification failed'
          );
        }
      },
      modal: {
        ondismiss: async () => {
          const synced = await syncRazorpayPayment(orderId);
          if (synced.paid && synced.order) {
            onSuccess?.(synced.order);
          } else {
            clearPendingUpi();
            onError?.('Payment cancelled');
          }
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', (resp) => {
      clearPendingUpi();
      onError?.(resp.error?.description || 'Razorpay UPI payment failed');
    });
    rzp.open();
  } catch (err) {
    clearPendingUpi();
    onError?.(
      err.response?.data?.message || err.message || 'Unable to start Razorpay UPI'
    );
  }
};
