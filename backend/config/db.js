import mongoose from 'mongoose';
import User from '../models/User.js';
import Order from '../models/Order.js';

/**
 * Connect to MongoDB (Atlas or local) with resilient options and ensure 2dsphere indexes.
 */
const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Connection lost. Attempting reconnect...');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('[MongoDB] Reconnected to database.');
  });

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB] Connection error:', err.message);
  });

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    autoIndex: true,
  });

  // Ensure geospatial 2dsphere indexes exist on Atlas before matching orders
  await Promise.all([User.createIndexes(), Order.createIndexes()]);

  console.log(`MongoDB connected: ${conn.connection.host} (${conn.connection.name})`);
  return conn;
};

/**
 * Start a MongoDB Change Stream watcher on the Orders collection (for Atlas replica sets)
 * so external DB updates also push silent live-sync events to connected Socket.io clients.
 * @param {import('socket.io').Server | null} io
 */
export const startOrderChangeStream = (io) => {
  if (!io) return null;

  try {
    const changeStream = Order.watch([], { fullDocument: 'updateLookup' });

    changeStream.on('change', (change) => {
      const doc = change.fullDocument;
      if (!doc) return;

      const payload = {
        orderId: doc._id.toString(),
        status: doc.status,
        paymentStatus: doc.paymentStatus,
      };

      io.to('admins').emit('admin_order_updated', payload);
      if (doc.user) {
        io.to(doc.user.toString()).emit('order_db_synced', payload);
      }
      if (doc.technician) {
        io.to(doc.technician.toString()).emit('order_db_synced', payload);
      }
    });

    changeStream.on('error', (err) => {
      // Standalone MongoDB instances do not support change streams; fail gracefully
      console.warn('[MongoDB ChangeStream] Disabled:', err.message);
    });

    console.log('[MongoDB] Live Order Change Stream active.');
    return changeStream;
  } catch (err) {
    console.warn('[MongoDB ChangeStream] Unavailable:', err.message);
    return null;
  }
};

export default connectDB;
