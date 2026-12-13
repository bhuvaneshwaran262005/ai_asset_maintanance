import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BellOff } from 'lucide-react';
import api from '../../api/axios';
import { useSocket } from '../../context/SocketContext';
import SwiggyOrderCard from '../../components/SwiggyOrderCard';

const TechnicianRequests = () => {
  const {
    incomingRequests,
    fetchIncomingRequests,
    removeIncomingRequest,
  } = useSocket();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    fetchIncomingRequests().finally(() => setLoading(false));
  }, [fetchIncomingRequests]);

  const handleAccept = async (orderId) => {
    setBusyId(orderId);
    try {
      const { data } = await api.put(`/orders/${orderId}/accept`);
      removeIncomingRequest(orderId);
      toast.success(data.message || 'Order accepted!');
      navigate('/technician/active');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Order already taken');
      removeIncomingRequest(orderId);
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (orderId) => {
    setBusyId(orderId);
    try {
      await api.put(`/orders/${orderId}/reject`);
      removeIncomingRequest(orderId);
      toast('Request cancelled');
    } catch {
      toast.error('Failed to cancel request');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Incoming Requests</h1>

        <p className="text-sm text-slate-500 mt-1">
          Tap OK to accept or Reject to dismiss — customer phone &amp; full address unlock immediately.
        </p>

      </div>

      {loading && incomingRequests.length === 0 ? (
        <div className="space-y-4">
          {[...Array(2)].map((_, i) => (
            <div
              key={i}
              className="h-44 rounded-2xl bg-white border border-slate-200 animate-pulse"
            />
          ))}
        </div>

      ) : incomingRequests.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <BellOff className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="mt-3 font-semibold text-slate-800">
            No incoming requests right now
          </h3>

          <p className="text-sm text-slate-500 mt-1">
            New requests matching your skills and radius will pop up here instantly.
          </p>

        </div>

      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {incomingRequests.map((reqItem) => (
            <SwiggyOrderCard
              key={reqItem._id}
              request={reqItem}
              onAccept={handleAccept}
              onReject={handleReject}
              busy={busyId === reqItem._id}
            />

          ))}
        </div>

      )}
    </div>

  );
};

export default TechnicianRequests;
