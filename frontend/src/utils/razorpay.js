import api from '../api/axios';

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

/**
 * Dynamically load Razorpay Checkout JS SDK once.
 * @returns {Promise<boolean>}
 */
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

/**
 * Start a Razorpay UPI transaction for an order.
 * Switches cleanly between real Razorpay Checkout (when keys are set in backend/.env)
 * and the built-in Razorpay UPI Test Modal (when keys are not configured).
 */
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

    const options = {
      key: orderPayload.keyId,
      amount: orderPayload.amount,
      currency: orderPayload.currency || 'INR',
      name: 'Asset Management',
      description: itemLabel,
      order_id: orderPayload.razorpayOrderId,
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
            show_default_blocks: false,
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
          onSuccess?.(verifyRes.data.data);
        } catch (err) {
          onError?.(
            err.response?.data?.message || 'Payment verification failed'
          );
        }
      },
      modal: {
        ondismiss: () => {
          onError?.('Payment cancelled');
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', (resp) => {
      onError?.(resp.error?.description || 'Razorpay UPI payment failed');
    });
    rzp.open();
  } catch (err) {
    onError?.(
      err.response?.data?.message || err.message || 'Unable to start Razorpay UPI'
    );
  }
};
