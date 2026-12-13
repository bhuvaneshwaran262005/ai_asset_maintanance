import { useState } from 'react';
import MapView from './MapView';

const OrderForm = ({
  item,
  initialUser,
  prefillModel = '',
  prefillSpec = '',
  onSubmit,
  submitting,
}) => {
  const initialCoords = initialUser?.location?.coordinates || [77.209, 28.6139];
  const [form, setForm] = useState({
    model: prefillModel,
    specification: prefillSpec,
    complaint: '',
    customerPhone: initialUser?.phone || '',
    alternatePhone: initialUser?.alternatePhone || '',
    customerAddress: initialUser?.address || '',
    landmark: initialUser?.landmark || '',
    propertyType: initialUser?.propertyType || 'home',
    preferredTimeSlot: initialUser?.preferredTimeSlot || 'anytime',
    lat: initialCoords[1] || 28.6139,
    lng: initialCoords[0] || 77.209,
  });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const nextErrors = {};
    if (!form.model.trim()) nextErrors.model = 'Device model is required';
    if (!form.complaint.trim())
      nextErrors.complaint = 'Please describe the issue or complaint';
    if (!form.customerPhone.trim())
      nextErrors.customerPhone = 'Contact phone number is required';
    if (!form.customerAddress.trim())
      nextErrors.customerAddress = 'Service address is required';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      serviceItem: item._id,
      model: form.model.trim(),
      specification: form.specification.trim(),
      complaint: form.complaint.trim(),
      customerPhone: form.customerPhone.trim(),
      alternatePhone: form.alternatePhone.trim(),
      customerAddress: form.customerAddress.trim(),
      landmark: form.landmark.trim(),
      propertyType: form.propertyType,
      preferredTimeSlot: form.preferredTimeSlot,
      customerLocation: {
        type: 'Point',
        coordinates: [Number(form.lng), Number(form.lat)],
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Electronics Item
          </label>

          <input
            type="text"
            value={item.name}
            readOnly
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-slate-700 font-semibold cursor-not-allowed"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Brand & Model <span className="text-rose-500">*</span>

          </label>

          <input
            type="text"
            value={form.model}
            onChange={(e) => setForm({ ...form, model: e.target.value })}
            placeholder={`e.g. Samsung / LG / Dell (${item.name})`}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
          />
          {errors.model && (
            <p className="text-xs text-rose-600 mt-1">{errors.model}</p>

          )}
        </div>

      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Specification / Details
        </label>

        <textarea
          rows={2}
          value={form.specification}
          onChange={(e) => setForm({ ...form, specification: e.target.value })}
          placeholder="e.g. 1.5 Ton Split Inverter, 55-inch 4K Smart TV, 16GB RAM..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Complaint / Issue Description <span className="text-rose-500">*</span>

        </label>

        <textarea
          rows={3}
          value={form.complaint}
          onChange={(e) => setForm({ ...form, complaint: e.target.value })}
          placeholder="Describe what is wrong with the device..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
        />
        {errors.complaint && (
          <p className="text-xs text-rose-600 mt-1">{errors.complaint}</p>

        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Contact Phone <span className="text-rose-500">*</span>

          </label>

          <input
            type="text"
            value={form.customerPhone}
            onChange={(e) => setForm({ ...form, customerPhone: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
          />
          {errors.customerPhone && (
            <p className="text-xs text-rose-600 mt-1">{errors.customerPhone}</p>

          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Full Service Address <span className="text-rose-500">*</span>

          </label>

          <input
            type="text"
            value={form.customerAddress}
            onChange={(e) => setForm({ ...form, customerAddress: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none"
          />
          {errors.customerAddress && (
            <p className="text-xs text-rose-600 mt-1">{errors.customerAddress}</p>

          )}
        </div>

      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Alternate Phone (Optional)
          </label>
          <input
            type="text"
            value={form.alternatePhone}
            onChange={(e) =>
              setForm({ ...form, alternatePhone: e.target.value })
            }
            placeholder="Backup phone number"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Nearby Landmark (Optional)
          </label>
          <input
            type="text"
            value={form.landmark}
            onChange={(e) => setForm({ ...form, landmark: e.target.value })}
            placeholder="e.g. Near SBI ATM / Gate 2"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Property Type
          </label>
          <select
            value={form.propertyType}
            onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white outline-none"
          >
            <option value="home">Independent Home</option>
            <option value="apartment">Apartment / Flat</option>
            <option value="office">Office</option>
            <option value="shop">Shop / Commercial</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Preferred Visit Slot
          </label>
          <select
            value={form.preferredTimeSlot}
            onChange={(e) =>
              setForm({ ...form, preferredTimeSlot: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white outline-none"
          >
            <option value="anytime">Anytime (Flexible)</option>
            <option value="morning">Morning (9 AM - 12 PM)</option>
            <option value="afternoon">Afternoon (12 PM - 4 PM)</option>
            <option value="evening">Evening (4 PM - 8 PM)</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Service Location (Pinpoint on Map)
        </label>

        <MapView
          lat={form.lat}
          lng={form.lng}
          selectable
          heightClass="h-56"
          onLocationChange={(lat, lng) => setForm((f) => ({ ...f, lat, lng }))}
        />

      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-semibold shadow-sm transition"
        >
          {submitting ? 'Submitting Request...' : 'Book Service Technician'}
        </button>

      </div>

    </form>

  );
};

export default OrderForm;
