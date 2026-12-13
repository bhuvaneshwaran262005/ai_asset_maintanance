import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Order from '../models/Order.js';
import { getCorsOptions } from './cors.js';

let ioInstance = null;

export const initSocket = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: getCorsOptions(),
  });

  ioInstance.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization;
      const token =
        socket.handshake.auth?.token ||
        (authHeader && authHeader.startsWith('Bearer ')
          ? authHeader.split(' ')[1]
          : null);

      if (!token) {
        return next(new Error('Authentication error: token missing'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('_id name role isActive');

      if (!user || !user.isActive) {
        return next(new Error('Authentication error: user not found or blocked'));
      }

      socket.user = {
        id: user._id.toString(),
        name: user.name,
        role: user.role,
      };
      return next();
    } catch {
      return next(new Error('Authentication error: invalid token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userId = socket.user.id;

    socket.join(userId);
    if (socket.user.role === 'admin') {
      socket.join('admins');
    }
    console.log(`[Socket] Connected: ${socket.user.name} (${socket.user.role}) -> room ${userId}`);

    socket.on('technician_location', async (payload) => {
      try {
        if (socket.user.role !== 'technician') return;
        const { orderId, lat, lng } = payload || {};
        if (
          !orderId ||
          typeof lat !== 'number' ||
          typeof lng !== 'number' ||
          Number.isNaN(lat) ||
          Number.isNaN(lng)
        ) {
          return;
        }

        await User.findByIdAndUpdate(userId, {
          location: { type: 'Point', coordinates: [lng, lat] },
        });

        const order = await Order.findOne({
          _id: orderId,
          technician: userId,
          status: { $in: ['accepted', 'reached', 'in_progress'] },
        }).select('user status');

        if (order) {
          ioInstance.to(order.user.toString()).emit('technician_location_update', {
            orderId,
            lat,
            lng,
            updatedAt: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.error('Socket technician_location error:', err.message);
      }
    });

    socket.on('disconnect', (reason) => {
      console.log(`[Socket] Disconnected: ${socket.user.name} (${reason})`);
    });
  });

  return ioInstance;
};

export const getIO = () => ioInstance;
