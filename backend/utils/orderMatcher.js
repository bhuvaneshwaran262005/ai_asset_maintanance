import User from '../models/User.js';
import Order from '../models/Order.js';
import Notification from '../models/Notification.js';
import { getIO } from '../config/socket.js';
import { calculateDistanceKm, extractApproximateArea } from './distance.js';

// Keep track of active widen & expiry timers per orderId
const activeTimers = new Map();

/**
 * Clear pending widen/expiry timers for an order once accepted, cancelled, or expired.
 * @param {string} orderId
 */
export const clearOrderTimers = (orderId) => {
  const key = orderId.toString();
  const timers = activeTimers.get(key);
  if (timers) {
    if (timers.widenTimer) clearTimeout(timers.widenTimer);
    if (timers.expiryTimer) clearTimeout(timers.expiryTimer);
    activeTimers.delete(key);
  }
};

/**
 * Query eligible technicians within radiusKm using MongoDB $near.
 */
export const findNearbyTechnicians = async ({
  coordinates,
  serviceItemId,
  radiusKm,
  excludeIds = [],
}) => {
  const query = {
    role: 'technician',
    isActive: true,
    isAvailable: true,
    serviceItems: serviceItemId,
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates,
        },
        $maxDistance: radiusKm * 1000,
      },
    },
  };

  if (excludeIds.length > 0) {
    query._id = { $nin: excludeIds };
  }

  return User.find(query).select('_id name location');
};

/**
 * Notify a list of technicians about a pending order via Socket.io and Notification docs.
 * Intentionally omits customer phone and exact street address.
 */
const notifyTechniciansForOrder = async (order, technicians) => {
  if (!technicians || technicians.length === 0) return [];

  const io = getIO();
  const area = extractApproximateArea(order.customerAddress);
  const customerCoords = order.customerLocation?.coordinates || [0, 0];

  const notificationsToCreate = [];
  const socketPayloads = [];
  const newlyNotifiedIds = [];

  for (const tech of technicians) {
    const techCoords = tech.location?.coordinates || [0, 0];
    const distanceKm = calculateDistanceKm(customerCoords, techCoords);

    const payload = {
      orderId: order._id.toString(),
      itemName: order.itemName,
      model: order.model,
      specification: order.specification,
      complaint: order.complaint,
      distanceKm,
      approximateArea: area,
      createdAt: order.createdAt,
    };

    notificationsToCreate.push({
      recipient: tech._id,
      order: order._id,
      type: 'new_order',
      message: `New ${order.itemName} (${order.model}) repair request ~${distanceKm} km away in ${area}`,
      meta: payload,
      isRead: false,
      isActive: true,
    });

    socketPayloads.push({ techId: tech._id.toString(), payload });
    newlyNotifiedIds.push(tech._id);
  }

  // Persist Order.notifiedTechnicians and Notification docs BEFORE emitting socket events
  // so any immediate REST fetch triggered by the socket sees committed DB state.
  if (newlyNotifiedIds.length > 0) {
    await Order.findByIdAndUpdate(order._id, {
      $addToSet: { notifiedTechnicians: { $each: newlyNotifiedIds } },
    });
    await Notification.insertMany(notificationsToCreate);
  }

  if (io) {
    for (const { techId, payload } of socketPayloads) {
      io.to(techId).emit('new_order', payload);
    }
    io.to('admins').emit('admin_order_updated', {
      orderId: order._id.toString(),
      status: 'pending',
    });
    console.log(
      `[OrderMatcher] Emitted new_order for ${order.itemName} (${order._id}) to ${socketPayloads.length} technician(s)`
    );
  }

  return newlyNotifiedIds;
};

/**
 * Run staged geospatial matching (RADIUS_START_KM -> RADIUS_MAX_KM -> ORDER_EXPIRY_MINUTES).
 * @param {import('mongoose').Document} order
 */
export const startOrderMatching = async (order) => {
  const startRadiusKm = Number(process.env.RADIUS_START_KM) || 5;
  const maxRadiusKm = Number(process.env.RADIUS_MAX_KM) || 10;
  const widenDelayMs = (Number(process.env.RADIUS_WIDEN_SECONDS) || 60) * 1000;
  const expiryDelayMs = (Number(process.env.ORDER_EXPIRY_MINUTES) || 10) * 60 * 1000;

  const coordinates = order.customerLocation?.coordinates;
  if (!coordinates || coordinates.length !== 2) return;

  // Stage 1: Notify technicians within initial radius (default 5 km)
  try {
    const initialTechs = await findNearbyTechnicians({
      coordinates,
      serviceItemId: order.serviceItem,
      radiusKm: startRadiusKm,
    });
    await notifyTechniciansForOrder(order, initialTechs);
  } catch (err) {
    console.error('Stage 1 technician matching failed:', err.message);
  }

  // Stage 2: Widen radius after 60s if still pending
  const widenTimer = setTimeout(async () => {
    try {
      const currentOrder = await Order.findById(order._id);
      if (!currentOrder || currentOrder.status !== 'pending') return;

      const excluded = [
        ...(currentOrder.notifiedTechnicians || []),
        ...(currentOrder.rejectedBy || []),
      ];

      const widenedTechs = await findNearbyTechnicians({
        coordinates: currentOrder.customerLocation.coordinates,
        serviceItemId: currentOrder.serviceItem,
        radiusKm: maxRadiusKm,
        excludeIds: excluded,
      });

      await notifyTechniciansForOrder(currentOrder, widenedTechs);
    } catch (err) {
      console.error('Stage 2 widened matching failed:', err.message);
    }
  }, widenDelayMs);

  // Stage 3: Expire order if unaccepted after ORDER_EXPIRY_MINUTES
  const expiryTimer = setTimeout(async () => {
    try {
      const expiredOrder = await Order.findOneAndUpdate(
        { _id: order._id, status: 'pending' },
        {
          status: 'expired',
          $push: { statusHistory: { status: 'expired', at: new Date() } },
        },
        { new: true }
      );

      if (!expiredOrder) {
        clearOrderTimers(order._id);
        return;
      }

      await Notification.updateMany(
        { order: expiredOrder._id, type: 'new_order' },
        { isActive: false }
      );

      const io = getIO();

      for (const techId of expiredOrder.notifiedTechnicians || []) {
        if (io) {
          io.to(techId.toString()).emit('order_taken', {
            orderId: expiredOrder._id.toString(),
            reason: 'expired',
          });
        }
      }

      await Notification.create({
        recipient: expiredOrder.user,
        order: expiredOrder._id,
        type: 'order_expired',
        message: `Your ${expiredOrder.itemName} (${expiredOrder.model}) request expired as no technician was available.`,
        isActive: true,
      });

      if (io) {
        io.to(expiredOrder.user.toString()).emit('order_expired', {
          orderId: expiredOrder._id.toString(),
          status: 'expired',
        });
        io.to('admins').emit('admin_order_updated', {
          orderId: expiredOrder._id.toString(),
          status: 'expired',
        });
      }

      clearOrderTimers(order._id);
    } catch (err) {
      console.error('Order expiry handler failed:', err.message);
    }
  }, expiryDelayMs);

  if (typeof widenTimer.unref === 'function') widenTimer.unref();
  if (typeof expiryTimer.unref === 'function') expiryTimer.unref();

  activeTimers.set(order._id.toString(), { widenTimer, expiryTimer });
};
