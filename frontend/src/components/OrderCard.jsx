import { Link } from 'react-router-dom';
import { Calendar, Star, UserCheck } from 'lucide-react';
import {
  STATUS_STYLES,
  DEFAULT_ITEM_IMAGE,
  formatCurrency,
  formatDateTime,
  getItemImageUrl,
} from '../utils/helpers';

const OrderCard = ({ order, linkTo, onCancel }) => {
  const statusInfo = STATUS_STYLES[order.status] || STATUS_STYLES.pending;
  const imageSrc = getItemImageUrl(order.serviceItem || order.itemName);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <img
            src={imageSrc}
            alt={order.itemName}
            onError={(e) => {
              e.currentTarget.src = DEFAULT_ITEM_IMAGE;
            }}
            className="w-12 h-12 rounded-xl object-cover border border-slate-200 flex-shrink-0"
          />

          <div>
            <h3 className="font-bold text-slate-900">
              {order.itemName} — <span className="font-medium">{order.model}</span>

            </h3>

            <p className="text-sm text-slate-600 mt-1 line-clamp-2">
              {order.complaint}
            </p>

            <p className="inline-flex items-center gap-1.5 text-xs text-slate-400 mt-2">
              <Calendar className="w-3.5 h-3.5" />
              {formatDateTime(order.createdAt)}
            </p>

          </div>

        </div>

        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusInfo.bg}`}
        >
          {statusInfo.label}
        </span>

      </div>

      {order.technician && (
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-sm">
          <div className="flex items-center gap-2 text-slate-700">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            <span className="font-medium">{order.technician.name}</span>

            <span className="text-slate-400">•</span>

            <span>{order.technician.phone}</span>

            <span className="text-slate-400">•</span>

            <span>{order.technician.experience || 0} yrs exp</span>

          </div>

          {order.technician.averageRating > 0 && (
            <span className="inline-flex items-center gap-1 text-amber-600 font-semibold text-xs">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {order.technician.averageRating}
            </span>

          )}
        </div>

      )}

      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          {order.status === 'completed' && (
            <span
              className={`text-sm font-bold ${
                order.paymentStatus === 'paid'
                  ? 'text-emerald-700'
                  : 'text-amber-700'
              }`}
            >
              {order.paymentStatus === 'paid'
                ? `Paid: ${formatCurrency(order.amount)} (${
                    order.paymentMethod === 'upi'
                      ? 'RAZORPAY UPI'
                      : order.paymentMethod?.toUpperCase()
                  })`
                : `Payment Pending: ${formatCurrency(order.amount)} (Razorpay UPI)`}
            </span>

          )}
        </div>

        <div className="flex items-center gap-2">
          {order.status === 'pending' && onCancel && (
            <button
              type="button"
              onClick={() => onCancel(order._id)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 transition"
            >
              Cancel Order
            </button>

          )}
          {linkTo && (
            <Link
              to={linkTo}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-brand-600 hover:bg-brand-700 transition"
            >
              View Details
            </Link>

          )}
        </div>

      </div>

    </div>

  );
};

export default OrderCard;
