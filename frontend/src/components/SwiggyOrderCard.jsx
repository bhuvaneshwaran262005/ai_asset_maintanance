import { MapPin, Check, X, Clock, BellRing } from 'lucide-react';
import { formatDateTime, getItemIconComponent } from '../utils/helpers';

/**
 * Instant incoming order notification card with one clear action method:
 * OK (Accept) and Reject buttons.
 */
const SwiggyOrderCard = ({ request, onAccept, onReject, busy = false }) => {
  const Icon = getItemIconComponent(request.serviceItem?.icon || request.itemName);

  return (
    <div className="bg-white rounded-2xl border-2 border-emerald-500 shadow-lg overflow-hidden">
      {/* Live Notification Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white px-4 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-80" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white" />
          </span>
          <span className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
            <BellRing className="w-3.5 h-3.5" />
            New Repair Request
          </span>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur text-xs font-bold">
          ~{request.distanceKm ?? 0} km away
        </span>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        {/* Item & Area Details */}
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center flex-shrink-0 border border-emerald-100">
            <Icon className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-slate-900 leading-tight">
              {request.itemName} — {request.model}
            </h3>
            {request.specification && (
              <p className="text-xs text-slate-500 mt-0.5">
                Specs: {request.specification}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-1.5">
              <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                <MapPin className="w-3.5 h-3.5" />
                {request.approximateArea}
              </span>
              <span className="inline-flex items-center gap-1 text-slate-400">
                <Clock className="w-3.5 h-3.5" />
                {formatDateTime(request.createdAt)}
              </span>
            </div>
          </div>
        </div>

        {/* Complaint Box */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 block mb-0.5">
            Customer Complaint
          </span>
          {request.complaint}
        </div>

        {/* Single Clear Action Method: OK & Reject */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            disabled={busy}
            onClick={() => onReject(request._id)}
            className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-700 font-bold text-sm transition"
          >
            <X className="w-4 h-4" />
            Reject
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={() => onAccept(request._id)}
            className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm shadow-sm transition"
          >
            <Check className="w-4 h-4" />
            {busy ? 'Accepting...' : 'OK'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SwiggyOrderCard;
