import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
} from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import api from '../api/axios';

const SocketContext = createContext(null);

let sharedAudioCtx = null;

const getAudioContext = () => {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
};

export const playNotificationChime = (urgent = false) => {
  try {
    const ctx = getAudioContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const playTone = (freq, startOffset, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
      gain.gain.setValueAtTime(0.22, ctx.currentTime + startOffset);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        ctx.currentTime + startOffset + duration
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startOffset);
      osc.stop(ctx.currentTime + startOffset + duration + 0.02);
    };

    playTone(880, 0, 0.16);
    playTone(1174.66, 0.14, 0.24);
    if (urgent) {
      playTone(880, 0.44, 0.16);
      playTone(1318.5, 0.58, 0.3);
    }
    return true;
  } catch {
    return false;
  }
};

const vibrateDevice = () => {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([220, 100, 220]);
    }
  } catch {

  }
};

const PRIVATE_LAN_HOST =
  /^(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})$/;

const isLocalhostUrl = (url) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url);

const resolveSocketUrl = () => {
  if (import.meta.env.DEV && typeof window !== 'undefined') {
    return window.location.origin;
  }

  const hasWindow = typeof window !== 'undefined';
  const hostname = hasWindow ? window.location.hostname : '';
  const protocol = hasWindow ? window.location.protocol : 'http:';
  const isBrowserLocal = hostname === 'localhost' || hostname === '127.0.0.1';

  const envUrl = (import.meta.env.VITE_SOCKET_URL || '').trim();
  if (envUrl && (isBrowserLocal || !isLocalhostUrl(envUrl))) {
    if (
      hasWindow &&
      protocol === 'https:' &&
      envUrl.startsWith('http://') &&
      !isLocalhostUrl(envUrl)
    ) {
      return envUrl.replace(/^http:\/\//, 'https://');
    }
    return envUrl;
  }

  if (hasWindow) {
    if (protocol === 'http:' && PRIVATE_LAN_HOST.test(hostname)) {
      return `http://${hostname}:5000`;
    }
    if (hostname.includes('-frontend.')) {
      return `${protocol}//${hostname.replace('-frontend.', '.')}`;
    }
  }

  return 'http://localhost:5000';
};

export const SocketProvider = ({ children }) => {
  const { user, token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [soundReady, setSoundReady] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [lastOrderEvent, setLastOrderEvent] = useState(null);
  const [syncTick, setSyncTick] = useState(0);

  const socketRef = useRef(null);
  const seenRequestIdsRef = useRef(new Set());
  const initialSyncDoneRef = useRef(false);

  const userId = user?._id || null;
  const userRole = user?.role || null;

  const unlockAudio = useCallback(() => {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => setSoundReady(true))
        .catch(() => {});
    } else {
      setSoundReady(true);
    }
  }, []);

  useEffect(() => {
    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('keydown', unlockAudio);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, [unlockAudio]);

  const testNotificationSound = useCallback(() => {
    unlockAudio();
    playNotificationChime(true);
    vibrateDevice();
  }, [unlockAudio]);

  const fetchNotifications = useCallback(async () => {
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const { data } = await api.get('/users/notifications');
      if (data.success) {
        setNotifications(data.data.notifications || []);
        setUnreadCount(data.data.unreadCount || 0);
      }
    } catch {

    }
  }, [token]);

  const fetchIncomingRequests = useCallback(async () => {
    if (!token || userRole !== 'technician') {
      setIncomingRequests([]);
      seenRequestIdsRef.current.clear();
      initialSyncDoneRef.current = false;
      return;
    }
    try {
      const { data } = await api.get('/technician/requests');
      if (data.success) {
        const list = data.data || [];

        if (initialSyncDoneRef.current) {
          const newlyDiscovered = list.filter(
            (item) => !seenRequestIdsRef.current.has(item._id)
          );
          if (newlyDiscovered.length > 0) {
            playNotificationChime(true);
            vibrateDevice();
            const first = newlyDiscovered[0];
            toast.success(
              `New request: ${first.itemName} (${first.model}) ~${first.distanceKm} km away`,
              { duration: 6000 }
            );
            setLastOrderEvent({
              type: 'new_order',
              payload: { orderId: first._id, ...first },
              at: Date.now(),
            });
          }
        }
        list.forEach((item) => seenRequestIdsRef.current.add(item._id));
        initialSyncDoneRef.current = true;
        setIncomingRequests(list);
      }
    } catch {

    }
  }, [token, userRole]);

  const removeIncomingRequest = useCallback((orderId) => {
    seenRequestIdsRef.current.add(orderId);
    setIncomingRequests((prev) =>
      prev.filter((r) => (r._id || r.orderId) !== orderId)
    );
  }, []);

  const markAsRead = async (id) => {
    try {
      await api.put(`/users/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {

    }
  };

  const markAllAsRead = async () => {
    try {
      await api.put('/users/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {

    }
  };

  useEffect(() => {
    if (!token || !userId) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setIsConnected(false);
      }
      setNotifications([]);
      setUnreadCount(0);
      setIncomingRequests([]);
      seenRequestIdsRef.current.clear();
      initialSyncDoneRef.current = false;
      return;
    }

    fetchNotifications();
    if (userRole === 'technician') {
      fetchIncomingRequests();
    }

    const socketUrl = resolveSocketUrl();
    const newSocket = io(socketUrl, {
      path: '/socket.io',
      auth: { token },
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    newSocket.on('connect', () => {
      setIsConnected(true);
      fetchNotifications();
      if (userRole === 'technician') {
        fetchIncomingRequests();
      }
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    newSocket.on('connect_error', (err) => {
      setIsConnected(false);
      if (import.meta.env.DEV) {
        console.warn('Socket connection error:', err.message);
      }
    });

    newSocket.on('new_order', (payload) => {
      const orderId = payload.orderId;
      const alreadySeen = seenRequestIdsRef.current.has(orderId);
      seenRequestIdsRef.current.add(orderId);

      if (!alreadySeen) {
        playNotificationChime(true);
        vibrateDevice();
      }

      const mappedRequest = {
        _id: orderId,
        itemName: payload.itemName,
        model: payload.model,
        specification: payload.specification,
        complaint: payload.complaint,
        distanceKm: payload.distanceKm,
        approximateArea: payload.approximateArea,
        createdAt: payload.createdAt || new Date().toISOString(),
        status: 'pending',
      };

      setIncomingRequests((prev) => {
        if (prev.some((r) => r._id === mappedRequest._id)) return prev;
        return [mappedRequest, ...prev];
      });

      setNotifications((prev) => [
        {
          _id: `live-${orderId}-${Date.now()}`,
          order: orderId,
          type: 'new_order',
          message: `New ${payload.itemName} (${payload.model}) repair request ~${payload.distanceKm} km away in ${payload.approximateArea}`,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setUnreadCount((c) => c + 1);

      if (!alreadySeen) {
        toast.success(
          `New request: ${payload.itemName} (${payload.model}) ~${payload.distanceKm} km away`,
          { duration: 6000 }
        );
      }
      setLastOrderEvent({ type: 'new_order', payload, at: Date.now() });
      fetchNotifications();
    });

    newSocket.on('order_taken', (payload) => {
      if (payload?.orderId) {
        seenRequestIdsRef.current.add(payload.orderId);
        setIncomingRequests((prev) =>
          prev.filter((r) => r._id !== payload.orderId)
        );
      }
      setLastOrderEvent({ type: 'order_taken', payload, at: Date.now() });
      fetchNotifications();
    });

    newSocket.on('order_accepted', (payload) => {
      playNotificationChime(true);
      vibrateDevice();
      setNotifications((prev) => [
        {
          _id: `live-acc-${payload.orderId}-${Date.now()}`,
          order: payload.orderId,
          type: 'order_accepted',
          message: `${payload.technician?.name || 'A technician'} accepted your service request!`,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setUnreadCount((c) => c + 1);
      toast.success(
        `${payload.technician?.name || 'A technician'} accepted your service request!`
      );
      setLastOrderEvent({ type: 'order_accepted', payload, at: Date.now() });
      fetchNotifications();
    });

    newSocket.on('order_status_updated', (payload) => {
      playNotificationChime(false);
      vibrateDevice();
      const labelMap = {
        reached: 'Technician has arrived at your location!',
        in_progress: 'Your repair service is now in progress.',
        completed: 'Service completed! Please review your invoice.',
      };
      const msg = labelMap[payload.status] || `Order updated: ${payload.status}`;
      setNotifications((prev) => [
        {
          _id: `live-st-${payload.orderId}-${Date.now()}`,
          order: payload.orderId,
          type: 'order_status',
          message: msg,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setUnreadCount((c) => c + 1);
      toast.success(msg);
      setLastOrderEvent({
        type: 'order_status_updated',
        payload,
        at: Date.now(),
      });
      fetchNotifications();
    });

    newSocket.on('order_expired', (payload) => {
      playNotificationChime(false);
      const msg =
        'Your pending service request expired with no available technician.';
      setNotifications((prev) => [
        {
          _id: `live-exp-${payload?.orderId || Date.now()}`,
          order: payload?.orderId,
          type: 'order_expired',
          message: msg,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      setUnreadCount((c) => c + 1);
      toast.error(msg);
      setLastOrderEvent({ type: 'order_expired', payload, at: Date.now() });
      fetchNotifications();
    });

    newSocket.on('payment_completed', (payload) => {
      playNotificationChime(false);
      vibrateDevice();
      toast.success(
        `UPI payment of ₹${payload.amount} confirmed via Razorpay!`
      );
      setLastOrderEvent({
        type: 'payment_completed',
        payload,
        at: Date.now(),
      });
      fetchNotifications();
    });

    newSocket.on('admin_order_updated', (payload) => {
      setLastOrderEvent({
        type: 'admin_order_updated',
        payload,
        at: Date.now(),
      });
    });

    newSocket.on('order_db_synced', (payload) => {
      setLastOrderEvent({
        type: 'order_db_synced',
        payload,
        at: Date.now(),
      });
      setSyncTick((t) => t + 1);
    });

    const syncAll = () => {
      fetchNotifications();
      setSyncTick((t) => t + 1);
      if (userRole === 'technician') {
        fetchIncomingRequests();
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncAll();
      }
    };

    window.addEventListener('focus', syncAll);
    document.addEventListener('visibilitychange', handleVisibility);

    let fallbackTimer = null;
    if (userRole === 'technician' || userRole === 'user') {
      fallbackTimer = setInterval(syncAll, 4000);
    }

    return () => {
      window.removeEventListener('focus', syncAll);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (fallbackTimer) clearInterval(fallbackTimer);
      newSocket.disconnect();
      socketRef.current = null;
      setSocket(null);
      setIsConnected(false);
    };
  }, [token, userId, userRole, fetchNotifications, fetchIncomingRequests]);

  return (
    <SocketContext.Provider
      value={{
        socket,
        isConnected,
        soundReady,
        notifications,
        unreadCount,
        incomingRequests,
        lastOrderEvent,
        syncTick,
        testNotificationSound,
        fetchNotifications,
        fetchIncomingRequests,
        removeIncomingRequest,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </SocketContext.Provider>

  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
};
