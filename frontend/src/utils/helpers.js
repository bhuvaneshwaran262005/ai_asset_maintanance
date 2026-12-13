import {
  Laptop,
  Tv,
  Refrigerator,
  Fan,
  Wind,
  WashingMachine,
  Microwave,
  Wrench,
  Smartphone,
  Cpu,
} from 'lucide-react';

export const STATUS_STYLES = {
  pending: {
    label: 'Pending',
    bg: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  accepted: {
    label: 'Accepted',
    bg: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  reached: {
    label: 'Technician Reached',
    bg: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  in_progress: {
    label: 'In Progress',
    bg: 'bg-purple-100 text-purple-800 border-purple-200',
  },
  completed: {
    label: 'Completed',
    bg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  cancelled: {
    label: 'Cancelled',
    bg: 'bg-slate-200 text-slate-700 border-slate-300',
  },
  expired: {
    label: 'Expired',
    bg: 'bg-rose-100 text-rose-800 border-rose-200',
  },
};

export const ICON_MAP = {
  laptop: Laptop,
  tv: Tv,
  fridge: Refrigerator,
  refrigerator: Refrigerator,
  fan: Fan,
  ac: Wind,
  'washing-machine': WashingMachine,
  microwave: Microwave,
  smartphone: Smartphone,
  cpu: Cpu,
  wrench: Wrench,
};

export const getItemIconComponent = (iconKey) => {
  const normalized = (iconKey || 'wrench').toLowerCase().trim();
  return ICON_MAP[normalized] || Wrench;
};

export const formatCurrency = (val) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(num);
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
};

export const getRoleHomePath = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'technician') return '/technician';
  return '/dashboard';
};

/**
 * Optimistically merge a real-time Socket.io order event directly into an Order
 * object so the UI reflects technician actions in 0ms without waiting for a reload.
 */
export const applyOrderEventToOrder = (order, event) => {
  if (!order || !event?.payload) return order;
  const { type, payload } = event;
  if (payload.orderId !== order._id) return order;

  const history = Array.isArray(order.statusHistory) ? [...order.statusHistory] : [];
  const appendHistory = (nextStatus, timestamp) => {
    if (!history.some((h) => h.status === nextStatus)) {
      history.push({ status: nextStatus, at: timestamp || new Date().toISOString() });
    }
  };

  if (type === 'order_accepted') {
    appendHistory('accepted', payload.acceptedAt);
    return {
      ...order,
      status: 'accepted',
      acceptedAt: payload.acceptedAt || new Date().toISOString(),
      technician: payload.technician || order.technician,
      statusHistory: history,
    };
  }

  if (type === 'order_status_updated' || type === 'payment_completed') {
    const nextStatus = payload.status || order.status;
    const at =
      payload.completedAt ||
      payload.startedAt ||
      payload.reachedAt ||
      new Date().toISOString();
    appendHistory(nextStatus, at);
    return {
      ...order,
      status: nextStatus,
      reachedAt: payload.reachedAt || order.reachedAt,
      startedAt: payload.startedAt || order.startedAt,
      completedAt: payload.completedAt || order.completedAt,
      amount: payload.amount !== undefined ? payload.amount : order.amount,
      paymentMethod: payload.paymentMethod || order.paymentMethod,
      paymentStatus: payload.paymentStatus || order.paymentStatus,
      razorpayPaymentId: payload.razorpayPaymentId || order.razorpayPaymentId,
      serviceNotes:
        payload.serviceNotes !== undefined ? payload.serviceNotes : order.serviceNotes,
      statusHistory: history,
    };
  }

  if (type === 'order_expired') {
    appendHistory('expired', new Date().toISOString());
    return {
      ...order,
      status: 'expired',
      statusHistory: history,
    };
  }

  return order;
};
