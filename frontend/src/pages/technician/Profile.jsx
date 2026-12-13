import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import MapView from '../../components/MapView';

const TechnicianProfile = () => {
  const { user, updateUserLocal } = useAuth();
  const coords = user?.location?.coordinates || [77.209, 28.6139];

  const [allItems, setAllItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState(
    (user?.serviceItems || []).map((i) => (typeof i === 'string' ? i : i._id))
  );
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    address: user?.address || '',
    experience: user?.experience || 0,
    bio: user?.bio || '',
    lat: coords[1] || 28.6139,
    lng: coords[0] || 77.209,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/items').then((res) => {
      if (res.data.success) setAllItems(res.data.data || []);
    });
  }, []);

  const toggleItem = (id) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      toast.error('Select at least one service item');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put('/technician/profile', {
        name: form.name,
        phone: form.phone,
        address: form.address,
        experience: Number(form.experience) || 0,
        bio: form.bio,
        serviceItems: selectedItems,
        location: {
          type: 'Point',
          coordinates: [Number(form.lng), Number(form.lat)],
        },
      });
      updateUserLocal(data.data);
      toast.success('Technician profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">Technician Profile</h1>

      <p className="text-sm text-slate-500 mt-1">
        Manage your supported electronics items, service base location, and bio.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Full Name
            </label>

            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Phone Number
            </label>

            <input
              type="text"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Address
            </label>

            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Experience (Years)
            </label>

            <input
              type="number"
              min="0"
              value={form.experience}
              onChange={(e) => setForm({ ...form, experience: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Bio / Certifications
          </label>

          <textarea
            rows={2}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">
            Electronics Items You Repair
          </label>

          <div className="flex flex-wrap gap-2">
            {allItems.map((item) => {
              const active = selectedItems.includes(item._id);
              return (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => toggleItem(item._id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    active
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-brand-400'
                  }`}
                >
                  {item.name}
                </button>

              );
            })}
          </div>

        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Current Base Location
          </label>

          <MapView
            lat={form.lat}
            lng={form.lng}
            selectable
            heightClass="h-56"
            onLocationChange={(lat, lng) => setForm((f) => ({ ...f, lat, lng }))}
          />

        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold"
        >
          {saving ? 'Saving...' : 'Save Technician Profile'}
        </button>

      </form>

    </div>

  );
};

export default TechnicianProfile;
