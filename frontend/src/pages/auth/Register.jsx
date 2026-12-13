import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Wrench, User, Briefcase } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import MapView from '../../components/MapView';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('user');
  const [items, setItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    alternatePhone: '',
    address: '',
    landmark: '',
    city: '',
    pincode: '',
    propertyType: 'home',
    preferredTimeSlot: 'anytime',
    experience: '',
    bio: '',
    lat: 28.6139,
    lng: 77.209,
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    api
      .get('/items')
      .then((res) => {
        if (res.data.success) setItems(res.data.data || []);
      })
      .catch(() => {});

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setForm((prev) => ({
            ...prev,
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
          }));
        },
        () => {

        }
      );
    }
  }, []);

  const toggleServiceItem = (id) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = 'Full name is required';
    if (!form.email.trim()) next.email = 'Valid email is required';
    if (form.password.length < 6)
      next.password = 'Password must be at least 6 characters';
    if (!form.phone.trim()) next.phone = 'Phone number is required';
    if (!form.address.trim()) next.address = 'Address is required';
    if (role === 'technician' && selectedItems.length === 0) {
      next.serviceItems = 'Select at least one electronics item you can repair';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
        alternatePhone: form.alternatePhone.trim(),
        address: form.address.trim(),
        landmark: form.landmark.trim(),
        city: form.city.trim(),
        pincode: form.pincode.trim(),
        propertyType: form.propertyType,
        preferredTimeSlot: form.preferredTimeSlot,
        role,
        location: {
          type: 'Point',
          coordinates: [Number(form.lng), Number(form.lat)],
        },
      };

      if (role === 'technician') {
        payload.serviceItems = selectedItems;
        payload.experience = Number(form.experience) || 0;
        payload.bio = form.bio.trim();
      }

      const registeredUser = await register(payload);
      toast.success(
        registeredUser.role === 'admin'
          ? 'First account created as Admin! Please sign in.'
          : 'Account created successfully! Please sign in.'
      );
      navigate('/login', {
        replace: true,
        state: { email: form.email.trim(), justRegistered: true },
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-brand-900 py-8 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-2xl bg-brand-600 text-white flex items-center justify-center shadow">
            <Wrench className="w-6 h-6" />
          </div>

          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Create your Asset Management account
            </h1>

            <p className="text-xs text-slate-500">
              First registered account automatically becomes platform Admin
            </p>

          </div>

        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          <button
            type="button"
            onClick={() => setRole('user')}
            className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition ${
              role === 'user'
                ? 'border-brand-600 bg-brand-50 text-brand-800 ring-2 ring-brand-200'
                : 'border-slate-200 hover:bg-slate-50 text-slate-600'
            }`}
          >
            <User className="w-5 h-5 flex-shrink-0" />
            <div>
              <p className="font-semibold text-sm">Customer</p>

              <p className="text-xs opacity-75">Book electronics repairs</p>

            </div>

          </button>

          <button
            type="button"
            onClick={() => setRole('technician')}
            className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition ${
              role === 'technician'
                ? 'border-brand-600 bg-brand-50 text-brand-800 ring-2 ring-brand-200'
                : 'border-slate-200 hover:bg-slate-50 text-slate-600'
            }`}
          >
            <Briefcase className="w-5 h-5 flex-shrink-0" />
            <div>
              <p className="font-semibold text-sm">Technician</p>

              <p className="text-xs opacity-75">Accept &amp; fulfill repairs</p>

            </div>

          </button>

        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Full Name
              </label>

              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
              {errors.name && (
                <p className="text-xs text-rose-600 mt-1">{errors.name}</p>

              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Email Address
              </label>

              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
              {errors.email && (
                <p className="text-xs text-rose-600 mt-1">{errors.email}</p>

              )}
            </div>

          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Password
              </label>

              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
              {errors.password && (
                <p className="text-xs text-rose-600 mt-1">{errors.password}</p>

              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Phone Number
              </label>

              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
              {errors.phone && (
                <p className="text-xs text-rose-600 mt-1">{errors.phone}</p>

              )}
            </div>

          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Address
            </label>

            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="House / Flat No., Street, Area"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
            />
            {errors.address && (
              <p className="text-xs text-rose-600 mt-1">{errors.address}</p>

            )}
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
                placeholder="Backup contact number"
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
                placeholder="e.g. Near Metro Gate 2"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                City (Optional)
              </label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="e.g. Chennai"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                PIN / Postal Code (Optional)
              </label>
              <input
                type="text"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                placeholder="e.g. 600001"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-brand-500 outline-none"
              />
            </div>
          </div>

          {role === 'user' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Property Type
                </label>
                <select
                  value={form.propertyType}
                  onChange={(e) =>
                    setForm({ ...form, propertyType: e.target.value })
                  }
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
                  Preferred Visit Time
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
          )}

          {role === 'technician' && (
            <div className="space-y-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div>
                <label className="block text-sm font-semibold text-slate-800 mb-2">
                  Electronics Items You Repair <span className="text-rose-500">*</span>

                </label>

                {items.length === 0 ? (
                  <p className="text-xs text-amber-700">
                    No active service items found. Ask admin to run seed script.
                  </p>

                ) : (
                  <div className="flex flex-wrap gap-2">
                    {items.map((item) => {
                      const active = selectedItems.includes(item._id);
                      return (
                        <button
                          key={item._id}
                          type="button"
                          onClick={() => toggleServiceItem(item._id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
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

                )}
                {errors.serviceItems && (
                  <p className="text-xs text-rose-600 mt-1">{errors.serviceItems}</p>

                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Experience (Years)
                  </label>

                  <input
                    type="number"
                    min="0"
                    value={form.experience}
                    onChange={(e) =>
                      setForm({ ...form, experience: e.target.value })
                    }
                    placeholder="e.g. 4"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Short Bio
                  </label>

                  <input
                    type="text"
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    placeholder="Certified HVAC & laptop specialist"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white outline-none"
                  />
                </div>

              </div>

            </div>

          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Your Location (GPS or pick on map)
            </label>

            <MapView
              lat={form.lat}
              lng={form.lng}
              selectable
              heightClass="h-52"
              onLocationChange={(lat, lng) =>
                setForm((prev) => ({ ...prev, lat, lng }))
              }
            />

          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white font-semibold transition shadow-sm"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>

        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Sign in
          </Link>

        </p>

      </div>

    </div>

  );
};

export default Register;
