import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Trash2, ArrowRight, ShieldCheck, Laptop } from 'lucide-react';
import api from '../../api/axios';
import { DEFAULT_ITEM_IMAGE, getItemImageUrl } from '../../utils/helpers';

const MyDevices = () => {
  const navigate = useNavigate();
  const [devices, setDevices] = useState([]);
  const [items, setItems] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    serviceItem: '',
    brandModel: '',
    serialNumber: '',
    warrantyUntil: '',
    notes: '',
  });

  const loadAll = async () => {
    try {
      const [devRes, itemRes, ordRes] = await Promise.all([
        api.get('/users/devices'),
        api.get('/items'),
        api.get('/orders/my'),
      ]);
      if (devRes.data.success) setDevices(devRes.data.data || []);
      if (itemRes.data.success) {
        const list = itemRes.data.data || [];
        setItems(list);
        if (list.length > 0 && !form.serviceItem) {
          setForm((f) => ({ ...f, serviceItem: list[0]._id }));
        }
      }
      if (ordRes.data.success) setOrders(ordRes.data.data || []);
    } catch {
      toast.error('Failed to load your devices');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleAddDevice = async (e) => {
    e.preventDefault();
    if (!form.serviceItem || !form.brandModel.trim()) {
      toast.error('Please select a category and enter brand/model');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.post('/users/devices', form);
      setDevices(data.data || []);
      setForm((prev) => ({
        ...prev,
        brandModel: '',
        serialNumber: '',
        warrantyUntil: '',
        notes: '',
      }));
      toast.success('Device added!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add device');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDevice = async (deviceId) => {
    try {
      const { data } = await api.delete(`/users/devices/${deviceId}`);
      setDevices(data.data || []);
      toast.success('Device removed');
    } catch {
      toast.error('Failed to remove device');
    }
  };

  const getRepairCount = (device) => {
    const targetModel = (device.brandModel || '').toLowerCase().trim();
    return orders.filter(
      (o) => (o.model || '').toLowerCase().trim() === targetModel
    ).length;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Devices</h1>
        <p className="text-sm text-slate-500 mt-1">
          Save your household or office electronics to track warranty dates and book repairs in one tap.
        </p>
      </div>

      <form
        onSubmit={handleAddDevice}
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
      >
        <h2 className="font-bold text-slate-900 text-sm">Register an Appliance / Device</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={form.serviceItem}
            onChange={(e) => setForm({ ...form, serviceItem: e.target.value })}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm outline-none"
          >
            {items.map((it) => (
              <option key={it._id} value={it._id}>
                {it.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            required
            value={form.brandModel}
            onChange={(e) => setForm({ ...form, brandModel: e.target.value })}
            placeholder="Brand & Model (e.g. Dell XPS 15)"
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
          />

          <input
            type="text"
            value={form.serialNumber}
            onChange={(e) => setForm({ ...form, serialNumber: e.target.value })}
            placeholder="Serial No. (Optional)"
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
          />

          <input
            type="date"
            value={form.warrantyUntil}
            onChange={(e) => setForm({ ...form, warrantyUntil: e.target.value })}
            title="Warranty expiry date"
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Location/notes (e.g. Living Room, 1.5 Ton Split AC)"
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Adding...' : 'Add Device'}
          </button>
        </div>
      </form>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div
              key={i}
              className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse"
            />
          ))}
        </div>
      ) : devices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Laptop className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="mt-3 font-semibold text-slate-800">No saved devices yet</h3>
          <p className="text-sm text-slate-500 mt-1">
            Add your laptop, AC, TV, or other appliances above for quick service booking.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {devices.map((dev) => {
            const itemObj = dev.serviceItem || { name: dev.itemName };
            const imageSrc = getItemImageUrl(itemObj);
            const isUnderWarranty =
              dev.warrantyUntil && new Date(dev.warrantyUntil) >= new Date();
            const repairs = getRepairCount(dev);
            const itemId =
              typeof dev.serviceItem === 'object'
                ? dev.serviceItem?._id
                : dev.serviceItem;

            return (
              <div
                key={dev._id}
                className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col justify-between"
              >
                <div className="h-36 bg-slate-100 overflow-hidden relative">
                  <img
                    src={imageSrc}
                    alt={dev.itemName}
                    onError={(e) => {
                      e.currentTarget.src = DEFAULT_ITEM_IMAGE;
                    }}
                    className="w-full h-full object-cover"
                  />
                  {isUnderWarranty && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-semibold shadow">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      In Warranty
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                      {dev.itemName}
                    </p>
                    <h3 className="text-lg font-bold text-slate-900">
                      {dev.brandModel}
                    </h3>
                    {dev.serialNumber && (
                      <p className="text-xs font-mono text-slate-500">
                        S/N: {dev.serialNumber}
                      </p>
                    )}
                    {dev.warrantyUntil && (
                      <p className="text-xs text-slate-500">
                        Warranty until:{' '}
                        {new Date(dev.warrantyUntil).toLocaleDateString()}
                      </p>
                    )}
                    {dev.notes && (
                      <p className="text-xs text-slate-600 pt-1">{dev.notes}</p>
                    )}
                    <p className="text-xs text-slate-400 pt-1">
                      Past service bookings: {repairs}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleDeleteDevice(dev._id)}
                      className="p-2 rounded-xl text-rose-600 hover:bg-rose-50"
                      title="Remove device"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/book/${itemId}`, {
                          state: {
                            prefillModel: dev.brandModel,
                            prefillSpec: dev.notes || '',
                          },
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold"
                    >
                      Book Repair <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyDevices;
