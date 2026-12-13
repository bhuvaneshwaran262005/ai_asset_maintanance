import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import OrderForm from '../../components/OrderForm';
import { DEFAULT_ITEM_IMAGE, getItemImageUrl } from '../../utils/helpers';

const ItemForm = () => {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get('/items')
      .then((res) => {
        const found = (res.data.data || []).find((i) => i._id === itemId);
        setItem(found || null);
      })
      .finally(() => setLoading(false));
  }, [itemId]);

  const handleCreateOrder = async (payload) => {
    setSubmitting(true);
    try {
      const { data } = await api.post('/orders', payload);
      toast.success(data.message || 'Service request submitted!');
      navigate(`/orders/${data.data._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 animate-pulse h-96" />
    );
  }

  if (!item) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
        <p className="text-slate-700 font-medium">Service item not found.</p>

        <Link
          to="/dashboard"
          className="inline-block mt-4 text-sm font-semibold text-brand-600"
        >
          Return to Dashboard
        </Link>

      </div>

    );
  }

  const imageSrc = getItemImageUrl(item);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Electronics
      </Link>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-4 pb-6 mb-6 border-b border-slate-100">
          <img
            src={imageSrc}
            alt={item.name}
            onError={(e) => {
              e.currentTarget.src = DEFAULT_ITEM_IMAGE;
            }}
            className="w-16 h-16 rounded-xl object-cover border border-slate-200 flex-shrink-0"
          />

          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Book {item.name} Repair
            </h1>

            <p className="text-sm text-slate-500">
              {item.description || 'Fill in the device details and issue below'}
            </p>

          </div>

        </div>

        <OrderForm
          item={item}
          initialUser={user}
          prefillModel={location.state?.prefillModel || ''}
          prefillSpec={location.state?.prefillSpec || ''}
          onSubmit={handleCreateOrder}
          submitting={submitting}
        />

      </div>

    </div>

  );
};

export default ItemForm;
