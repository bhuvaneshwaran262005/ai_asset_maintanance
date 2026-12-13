import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../api/axios';
import SwiggyOrderCard from './SwiggyOrderCard';

/**
 * Global floating Swiggy-style incoming order popup for technicians when they
 * are on secondary pages (History, Earnings, Profile, Active Job).
 * On /technician and /technician/requests, requests render inline on the page.
 */
const SwiggyOrderPopup = () => {
  const { user } = useAuth();
  const { incomingRequests, removeIncomingRequest } = useSocket();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [busyId, setBusyId] = useState(null);

  if (
    !user ||
    user.role !== 'technician' ||
    incomingRequests.length === 0 ||
    pathname === '/technician' ||
    pathname === '/technician/requests'
  ) {
    return null;
  }

  const latest = incomingRequests[0];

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
    <div className="no-print fixed bottom-20 md:bottom-6 right-3 left-3 sm:left-auto sm:right-6 sm:w-[420px] z-50 drop-shadow-2xl">
      <SwiggyOrderCard
        request={latest}
        onAccept={handleAccept}
        onReject={handleReject}
        busy={busyId === latest._id}
      />
    </div>
  );
};

export default SwiggyOrderPopup;
