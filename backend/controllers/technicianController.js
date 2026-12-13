import Order from '../models/Order.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { getIO } from '../config/socket.js';
import { calculateDistanceKm, extractApproximateArea } from '../utils/distance.js';
import { clearOrderTimers } from '../utils/orderMatcher.js';
import { sanitizeUser } from './authController.js';

/**
 * @desc    Get pending incoming requests notified to this technician (privacy-safe)
 * @route   GET /api/technician/requests
 * @access  Private (Technician)
 */
export const getIncomingRequests = async (req, res, next) => {
  try {
    const techId = req.user._id;
    const techCoords = req.user.location?.coordinates || [0, 0];

    const orders = await Order.find({
      status: 'pending',
      notifiedTechnicians: techId,
      rejectedBy: { $ne: techId },
    })
      .sort({ createdAt: -1 })
      .populate('serviceItem', 'name icon');

    const safeRequests = orders.map((order) => ({
      _id: order._id,
      itemName: order.itemName,
      serviceItem: order.serviceItem,
      model: order.model,
      specification: order.specification,
      complaint: order.complaint,
      distanceKm: calculateDistanceKm(
        order.customerLocation?.coordinates || [0, 0],
        techCoords
      ),
      approximateArea: extractApproximateArea(order.customerAddress),
      status: order.status,
      createdAt: order.createdAt,
    }));

    res.json({
      success: true,
      message: 'Incoming requests fetched',
      data: safeRequests,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Atomically accept a pending order (race-condition safe)
 * @route   PUT /api/orders/:id/accept
 * @access  Private (Technician)
 */
export const acceptOrder = async (req, res, next) => {
  try {
    const techId = req.user._id;

    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        status: 'pending',
        notifiedTechnicians: techId,
        rejectedBy: { $ne: techId },
      },
      {
        status: 'accepted',
        technician: techId,
        acceptedAt: new Date(),
        $push: { statusHistory: { status: 'accepted', at: new Date() } },
      },
      { new: true }
    )
      .populate('user', 'name phone')
      .populate('serviceItem', 'name icon');

    if (!order) {
      return res.status(409).json({
        success: false,
        message: 'Order already taken or no longer available',
        data: null,
      });
    }

    clearOrderTimers(order._id);

    await Notification.updateMany(
      { order: order._id, type: 'new_order' },
      { isActive: false }
    );

    const io = getIO();

    for (const notifiedId of order.notifiedTechnicians || []) {
      if (notifiedId.toString() !== techId.toString() && io) {
        io.to(notifiedId.toString()).emit('order_taken', {
          orderId: order._id.toString(),
          reason: 'accepted_by_other',
        });
      }
    }

    const techSummary = {
      _id: req.user._id,
      name: req.user.name,
      phone: req.user.phone,
      experience: req.user.experience,
      bio: req.user.bio,
      averageRating: req.user.averageRating,
      totalRatings: req.user.totalRatings,
      location: req.user.location,
    };

    await Notification.create({
      recipient: order.user._id,
      order: order._id,
      type: 'order_accepted',
      message: `${req.user.name} accepted your ${order.itemName} (${order.model}) service request.`,
      meta: { technician: techSummary },
      isActive: true,
    });

    if (io) {
      const userRoom = order.user._id.toString();
      io.to(userRoom).emit('order_accepted', {
        orderId: order._id.toString(),
        status: 'accepted',
        acceptedAt: order.acceptedAt,
        technician: techSummary,
      });
      io.to('admins').emit('admin_order_updated', {
        orderId: order._id.toString(),
        status: 'accepted',
      });
      console.log(`[Socket] Emitted order_accepted -> user room ${userRoom}`);
    }

    res.json({
      success: true,
      message: 'Order accepted! Customer details are now unlocked.',
      data: order,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Reject a pending order notification for this technician
 * @route   PUT /api/orders/:id/reject
 * @access  Private (Technician)
 */
export const rejectOrder = async (req, res, next) => {
  try {
    const techId = req.user._id;
    await Order.findByIdAndUpdate(req.params.id, {
      $addToSet: { rejectedBy: techId },
    });

    await Notification.updateMany(
      { order: req.params.id, recipient: techId, type: 'new_order' },
      { isActive: false, isRead: true }
    );

    res.json({
      success: true,
      message: 'Order request dismissed',
      data: null,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Mark order as reached customer location
 * @route   PUT /api/orders/:id/reached
 * @access  Private (Technician)
 */
export const markReached = async (req, res, next) => {
  try {
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, technician: req.user._id, status: 'accepted' },
      {
        status: 'reached',
        reachedAt: new Date(),
        $push: { statusHistory: { status: 'reached', at: new Date() } },
      },
      { new: true }
    )
      .populate('user', 'name phone')
      .populate('serviceItem', 'name icon');

    if (!order) {
      return res.status(400).json({
        success: false,
        message: 'Cannot mark reached: order not found or invalid state',
        data: null,
      });
    }

    await Notification.create({
      recipient: order.user._id,
      order: order._id,
      type: 'order_status',
      message: `Technician ${req.user.name} has reached your location.`,
      isActive: true,
    });

    const io = getIO();
    if (io) {
      const userRoom = order.user._id.toString();
      io.to(userRoom).emit('order_status_updated', {
        orderId: order._id.toString(),
        status: 'reached',
        reachedAt: order.reachedAt,
      });
      io.to('admins').emit('admin_order_updated', {
        orderId: order._id.toString(),
        status: 'reached',
      });
      console.log(`[Socket] Emitted order_status_updated (reached) -> user room ${userRoom}`);
    }

    res.json({
      success: true,
      message: 'Marked as reached customer location',
      data: order,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Start servicing the electronics item
 * @route   PUT /api/orders/:id/start
 * @access  Private (Technician)
 */
export const startService = async (req, res, next) => {
  try {
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, technician: req.user._id, status: 'reached' },
      {
        status: 'in_progress',
        startedAt: new Date(),
        $push: { statusHistory: { status: 'in_progress', at: new Date() } },
      },
      { new: true }
    )
      .populate('user', 'name phone')
      .populate('serviceItem', 'name icon');

    if (!order) {
      return res.status(400).json({
        success: false,
        message: 'Cannot start service: technician must reach location first',
        data: null,
      });
    }

    await Notification.create({
      recipient: order.user._id,
      order: order._id,
      type: 'order_status',
      message: `Service for your ${order.itemName} (${order.model}) is now in progress.`,
      isActive: true,
    });

    const io = getIO();
    if (io) {
      const userRoom = order.user._id.toString();
      io.to(userRoom).emit('order_status_updated', {
        orderId: order._id.toString(),
        status: 'in_progress',
        startedAt: order.startedAt,
      });
      io.to('admins').emit('admin_order_updated', {
        orderId: order._id.toString(),
        status: 'in_progress',
      });
      console.log(`[Socket] Emitted order_status_updated (in_progress) -> user room ${userRoom}`);
    }

    res.json({
      success: true,
      message: 'Service started',
      data: order,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Complete service, record final amount, payment method and notes
 * @route   PUT /api/orders/:id/complete
 * @access  Private (Technician)
 */
export const completeService = async (req, res, next) => {
  try {
    const { amount, paymentMethod, serviceNotes, collectLater } = req.body;
    const isUnpaidUpiRequest = paymentMethod === 'upi' && Boolean(collectLater);

    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, technician: req.user._id, status: 'in_progress' },
      {
        status: 'completed',
        amount: Number(amount),
        paymentMethod,
        paymentStatus: isUnpaidUpiRequest ? 'unpaid' : 'paid',
        serviceNotes: serviceNotes || '',
        completedAt: new Date(),
        $push: { statusHistory: { status: 'completed', at: new Date() } },
      },
      { new: true }
    )
      .populate('user', 'name phone')
      .populate('serviceItem', 'name icon');

    if (!order) {
      return res.status(400).json({
        success: false,
        message: 'Cannot complete service: order must be in progress',
        data: null,
      });
    }

    await Notification.create({
      recipient: order.user._id,
      order: order._id,
      type: 'order_status',
      message: isUnpaidUpiRequest
        ? `Service completed! Please pay ₹${order.amount} via Razorpay UPI on your order page.`
        : `Service completed! Final amount: ₹${order.amount} (${order.paymentMethod.toUpperCase()}). Please leave a review.`,
      isActive: true,
    });

    const io = getIO();
    if (io) {
      const userRoom = order.user._id.toString();
      io.to(userRoom).emit('order_status_updated', {
        orderId: order._id.toString(),
        status: 'completed',
        amount: order.amount,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        serviceNotes: order.serviceNotes,
        completedAt: order.completedAt,
      });
      io.to('admins').emit('admin_order_updated', {
        orderId: order._id.toString(),
        status: 'completed',
      });
      console.log(`[Socket] Emitted order_status_updated (completed) -> user room ${userRoom}`);
    }

    res.json({
      success: true,
      message: isUnpaidUpiRequest
        ? 'Service completed! Razorpay UPI payment request sent to customer.'
        : 'Service completed and payment recorded',
      data: order,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get technician's assigned orders (active & history)
 * @route   GET /api/technician/orders
 * @access  Private (Technician)
 */
export const getTechnicianOrders = async (req, res, next) => {
  try {
    const filter = { technician: req.user._id };
    if (req.query.status) {
      const statuses = req.query.status.split(',').map((s) => s.trim());
      filter.status = { $in: statuses };
    }

    const orders = await Order.find(filter)
      .sort({ updatedAt: -1 })
      .populate('user', 'name phone')
      .populate('serviceItem', 'name icon')
      .select('-notifiedTechnicians -rejectedBy');

    res.json({
      success: true,
      message: 'Technician orders fetched',
      data: orders,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get technician's earnings breakdown (today, week, month, total)
 * @route   GET /api/technician/earnings
 * @access  Private (Technician)
 */
export const getTechnicianEarnings = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const completedOrders = await Order.find({
      technician: req.user._id,
      status: 'completed',
      paymentStatus: 'paid',
    })
      .sort({ completedAt: -1 })
      .populate('user', 'name')
      .select('itemName model amount paymentMethod completedAt user rating');

    let today = 0;
    let week = 0;
    let month = 0;
    let total = 0;

    for (const ord of completedOrders) {
      const amt = ord.amount || 0;
      const doneAt = ord.completedAt
        ? new Date(ord.completedAt)
        : new Date(ord.updatedAt);
      total += amt;
      if (doneAt >= startOfToday) today += amt;
      if (doneAt >= startOfWeek) week += amt;
      if (doneAt >= startOfMonth) month += amt;
    }

    res.json({
      success: true,
      message: 'Technician earnings fetched',
      data: {
        today,
        week,
        month,
        total,
        completedCount: completedOrders.length,
        recentTransactions: completedOrders.slice(0, 20),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update technician availability status
 * @route   PUT /api/technician/availability
 * @access  Private (Technician)
 */
export const updateAvailability = async (req, res, next) => {
  try {
    const isAvailable =
      req.body.isAvailable !== undefined
        ? Boolean(req.body.isAvailable)
        : !req.user.isAvailable;

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { isAvailable },
      { new: true }
    ).populate('serviceItems', 'name icon');

    res.json({
      success: true,
      message: `You are now ${isAvailable ? 'available' : 'offline'}`,
      data: sanitizeUser(updated),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update technician's current GeoJSON location
 * @route   PUT /api/technician/location
 * @access  Private (Technician)
 */
export const updateLocation = async (req, res, next) => {
  try {
    const { coordinates } = req.body;
    if (!Array.isArray(coordinates) || coordinates.length !== 2) {
      return res.status(400).json({
        success: false,
        message: 'coordinates must be [lng, lat]',
        data: null,
      });
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      {
        location: {
          type: 'Point',
          coordinates: coordinates.map(Number),
        },
      },
      { new: true, runValidators: true }
    ).populate('serviceItems', 'name icon');

    res.json({
      success: true,
      message: 'Location updated',
      data: sanitizeUser(updated),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update technician profile including service items, experience, bio, location
 * @route   PUT /api/technician/profile
 * @access  Private (Technician)
 */
export const updateTechnicianProfile = async (req, res, next) => {
  try {
    const { name, phone, address, location, serviceItems, experience, bio } =
      req.body;
    const updates = {};

    if (name !== undefined) updates.name = name;
    if (phone !== undefined) updates.phone = phone;
    if (address !== undefined) updates.address = address;
    if (experience !== undefined) updates.experience = Number(experience) || 0;
    if (bio !== undefined) updates.bio = bio;
    if (Array.isArray(serviceItems) && serviceItems.length > 0) {
      updates.serviceItems = serviceItems;
    }
    if (
      location &&
      Array.isArray(location.coordinates) &&
      location.coordinates.length === 2
    ) {
      updates.location = {
        type: 'Point',
        coordinates: location.coordinates.map(Number),
      };
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).populate('serviceItems', 'name icon');

    res.json({
      success: true,
      message: 'Technician profile updated',
      data: sanitizeUser(updated),
    });
  } catch (err) {
    next(err);
  }
};
