import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, CheckCircle, XCircle } from 'lucide-react';
import api from '../../api/axios';
import { getItemIconComponent } from '../../utils/helpers';

const ICON_OPTIONS = [
  'laptop',
  'tv',
  'fridge',
  'fan',
  'ac',
  'washing-machine',
  'microwave',
  'smartphone',
  'cpu',
  'wrench',
];

const AdminServiceItems = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '',
    icon: 'wrench',
    description: '',
    isActive: true,
  });

  const loadItems = async () => {
    try {
      const { data } = await api.get('/items?all=true');
      if (data.success) setItems(data.data || []);
    } catch {
      toast.error('Failed to load service items');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm({ name: '', icon: 'wrench', description: '', isActive: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        const { data } = await api.put(`/items/${editingId}`, form);
        toast.success(data.message);
      } else {
        const { data } = await api.post('/items', form);
        toast.success(data.message);
      }
      resetForm();
      loadItems();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
  };

  const handleEdit = (item) => {
    setEditingId(item._id);
    setForm({
      name: item.name,
      icon: item.icon || 'wrench',
      description: item.description || '',
      isActive: item.isActive,
    });
  };

  const handleToggleActive = async (item) => {
    try {
      await api.put(`/items/${item._id}`, { isActive: !item.isActive });
      toast.success(
        `${item.name} ${!item.isActive ? 'enabled' : 'disabled'}`
      );
      loadItems();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.name}"?`)) return;
    try {
      await api.delete(`/items/${item._id}`);
      toast.success('Item deleted');
      loadItems();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Service Items Management
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Add, edit, enable, or remove electronics categories offered to customers.
        </p>
      </div>

      {/* Create / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
      >
        <h2 className="font-bold text-slate-900 text-sm">
          {editingId ? 'Edit Service Item' : 'Add New Service Item'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="text"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Item name (e.g. Printer)"
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
          />

          <select
            value={form.icon}
            onChange={(e) => setForm({ ...form, icon: e.target.value })}
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none"
          >
            {ICON_OPTIONS.map((ic) => (
              <option key={ic} value={ic}>
                Icon: {ic}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Short description..."
            className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>

        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              className="rounded border-slate-300"
            />
            Active (visible to customers)
          </label>

          <div className="space-x-2">
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              {editingId ? 'Update Item' : 'Add Item'}
            </button>
          </div>
        </div>
      </form>

      {/* Items List */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="h-32 bg-white rounded-2xl border border-slate-200 animate-pulse" />
        ) : (
          items.map((item) => {
            const Icon = getItemIconComponent(item.icon || item.name);
            return (
              <div
                key={item._id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{item.name}</h3>
                      <span
                        className={`text-xs font-semibold ${
                          item.isActive ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        {item.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-500">
                  {item.description || 'No description'}
                </p>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(item)}
                    className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
                    title={item.isActive ? 'Disable' : 'Enable'}
                  >
                    {item.isActive ? (
                      <XCircle className="w-4 h-4 text-amber-600" />
                    ) : (
                      <CheckCircle className="w-4 h-4 text-emerald-600" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    className="p-1.5 rounded-lg text-brand-600 hover:bg-brand-50"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default AdminServiceItems;
