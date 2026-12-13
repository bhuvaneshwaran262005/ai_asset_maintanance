import Order from '../models/Order.js';
import ServiceItem from '../models/ServiceItem.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { getIO } from '../config/socket.js';
import { startOrderMatching, clearOrderTimers } from '../utils/orderMatcher.js';

/**
 * @desc    Create a new service booking order and notify nearby technicians
 * @route   POST /api/orders
 * @access  Private (User)
 */
export const createOrder = async (req, res, next) => {
  try {
    const {
      serviceItem,
      model,
      specification,
      complaint,
      customerPhone,
      customerAddress,
      customerLocation,
    } = req.body;

    const itemDoc = await ServiceItem.findById(serviceItem);
    if (!itemDoc || !itemDoc.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Selected service item is not available',
        data: null,
      });
    }

    const coords =
      customerLocation?.coordinates?.length === 2
        ? customerLocation.coordinates.map(Number)
        : req.user.location?.coordinates || [0, 0];

    const order = await Order.create({
      user: req.user._id,
      serviceItem: itemDoc._id,
      itemName: itemDoc.name,
      model,
      specification: specification || '',
      complaint,
      customerPhone: customerPhone || req.user.phone,
      customerAddress: customerAddress || req.user.address,
      customerLocation: {
        type: 'Point',
        coordinates: coords,
      },
      status: 'pending',
      statusHistory: [{ status: 'pending', at: new Date() }],
    });

    await startOrderMatching(order);

    const populatedOrder = await Order.findById(order._id)
      .populate('serviceItem', 'name icon')
      .select('-notifiedTechnicians -rejectedBy');

    res.status(201).json({
      success: true,
      message: 'Service order placed! Searching for nearby technicians.',
      data: populatedOrder,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get orders belonging to the logged-in user
 * @route   GET /api/orders/my
 * @access  Private (User)
 */
export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate('serviceItem', 'name icon')
      .populate(
        'technician',
        'name phone experience bio averageRating totalRatings location'
      )
      .select('-notifiedTechnicians -rejectedBy');

    res.json({
      success: true,
      message: 'Your orders fetched',
      data: orders,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get single order detail (owner, assigned technician, or admin)
 * @route   GET /api/orders/:id
 * @access  Private
 */
export const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user', 'name email phone address')
      .populate(
        'technician',
        'name phone experience bio averageRating totalRatings location'
      )
      .populate('serviceItem', 'name icon');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
        data: null,
      });
    }

    const userId = req.user._id.toString();
    const isOwner = order.user?._id.toString() === userId;
    const isAssignedTech = order.technician?._id.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAssignedTech && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this order',
        data: null,
      });
    }

    res.json({
      success: true,
      message: 'Order details fetched',
      data: order,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Cancel a pending order (user only)
 * @route   PUT /api/orders/:id/cancel
 * @access  Private (User)
 */
export const cancelOrder = async (req, res, next) => {
  try {
    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id, status: 'pending' },
      {
        status: 'cancelled',
        $push: { statusHistory: { status: 'cancelled', at: new Date() } },
      },
      { new: true }
    );

    if (!order) {
      return res.status(400).json({
        success: false,
        message: 'Order cannot be cancelled (it may already be accepted or closed)',
        data: null,
      });
    }

    clearOrderTimers(order._id);

    await Notification.updateMany(
      { order: order._id, type: 'new_order' },
      { isActive: false }
    );

    const io = getIO();
    if (io) {
      for (const techId of order.notifiedTechnicians || []) {
        io.to(techId.toString()).emit('order_taken', {
          orderId: order._id.toString(),
          reason: 'cancelled',
        });
      }
      io.to('admins').emit('admin_order_updated', {
        orderId: order._id.toString(),
        status: 'cancelled',
      });
    }

    res.json({
      success: true,
      message: 'Order cancelled successfully',
      data: order,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Submit rating and review for a completed order
 * @route   POST /api/orders/:id/review
 * @access  Private (User)
 */
export const reviewOrder = async (req, res, next) => {
  try {
    const { rating, review } = req.body;
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found',
        data: null,
      });
    }

    if (order.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'You can only review completed orders',
        data: null,
      });
    }

    if (order.rating) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this order',
        data: null,
      });
    }

    order.rating = Number(rating);
    order.review = review || '';
    await order.save();

    if (order.technician) {
      const stats = await Order.aggregate([
        {
          $match: {
            technician: order.technician,
            rating: { $exists: true, $ne: null },
          },
        },
        {
          $group: {
            _id: '$technician',
            avgRating: { $avg: '$rating' },
            count: { $sum: 1 },
          },
        },
      ]);

      if (stats.length > 0) {
        await User.findByIdAndUpdate(order.technician, {
          averageRating: Math.round(stats[0].avgRating * 10) / 10,
          totalRatings: stats[0].count,
        });
      }
    }

    res.json({
      success: true,
      message: 'Thank you for your feedback!',
      data: order,
    });
  } catch (err) {
    next(err);
  }
};
