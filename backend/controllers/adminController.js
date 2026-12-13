import User from '../models/User.js';
import Order from '../models/Order.js';

/**
 * @desc    Get admin dashboard KPIs and chart datasets
 * @route   GET /api/admin/stats
 * @access  Private (Admin)
 */
export const getStats = async (req, res, next) => {
  try {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      totalUsers,
      totalTechnicians,
      totalOrders,
      statusCounts,
      revenueAgg,
      todayRevenueAgg,
      ordersPerDayAgg,
      revenuePerMonthAgg,
      ordersByItemAgg,
      topTechniciansAgg,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'technician' }),
      Order.countDocuments(),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: { status: 'completed', paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Order.aggregate([
        {
          $match: {
            status: 'completed',
            paymentStatus: 'paid',
            completedAt: { $gte: startOfToday },
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Order.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
            },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        {
          $match: {
            status: 'completed',
            paymentStatus: 'paid',
            completedAt: { $ne: null },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$completedAt' } },
            revenue: { $sum: '$amount' },
            jobs: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 12 },
      ]),
      Order.aggregate([
        { $group: { _id: '$itemName', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Order.aggregate([
        { $match: { status: 'completed', technician: { $ne: null } } },
        {
          $group: {
            _id: '$technician',
            completedJobs: { $sum: 1 },
            revenue: { $sum: '$amount' },
          },
        },
        { $sort: { completedJobs: -1, revenue: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'tech',
          },
        },
        { $unwind: '$tech' },
        {
          $project: {
            _id: 1,
            name: '$tech.name',
            averageRating: '$tech.averageRating',
            completedJobs: 1,
            revenue: 1,
          },
        },
      ]),
    ]);

    const statusMap = {
      pending: 0,
      accepted: 0,
      reached: 0,
      in_progress: 0,
      completed: 0,
      cancelled: 0,
      expired: 0,
    };
    for (const s of statusCounts) {
      statusMap[s._id] = s.count;
    }

    res.json({
      success: true,
      message: 'Admin statistics fetched',
      data: {
        summary: {
          totalUsers,
          totalTechnicians,
          totalOrders,
          pendingOrders: statusMap.pending,
          inProgressOrders:
            statusMap.accepted + statusMap.reached + statusMap.in_progress,
          completedOrders: statusMap.completed,
          cancelledOrders: statusMap.cancelled + statusMap.expired,
          totalRevenue: revenueAgg[0]?.total || 0,
          todayRevenue: todayRevenueAgg[0]?.total || 0,
        },
        charts: {
          ordersPerDay: ordersPerDayAgg.map((d) => ({
            date: d._id,
            orders: d.orders,
          })),
          revenuePerMonth: revenuePerMonthAgg.map((m) => ({
            month: m._id,
            revenue: m.revenue,
            jobs: m.jobs,
          })),
          ordersByItem: ordersByItemAgg.map((i) => ({
            name: i._id,
            value: i.count,
          })),
          topTechnicians: topTechniciansAgg,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get paginated list of users with search and filters
 * @route   GET /api/admin/users
 * @access  Private (Admin)
 */
export const getUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.role) filter.role = req.query.role;
    if (req.query.isActive === 'true') filter.isActive = true;
    if (req.query.isActive === 'false') filter.isActive = false;

    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('serviceItems', 'name'),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      message: 'Users fetched',
      data: {
        users,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get paginated technicians with rating, earnings, completed jobs
 * @route   GET /api/admin/technicians
 * @access  Private (Admin)
 */
export const getTechnicians = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = { role: 'technician' };
    if (req.query.isActive === 'true') filter.isActive = true;
    if (req.query.isActive === 'false') filter.isActive = false;
    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const [techs, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('serviceItems', 'name icon'),
      User.countDocuments(filter),
    ]);

    const techIds = techs.map((t) => t._id);
    const jobStats = await Order.aggregate([
      {
        $match: {
          technician: { $in: techIds },
          status: 'completed',
        },
      },
      {
        $group: {
          _id: '$technician',
          completedJobs: { $sum: 1 },
          totalEarnings: { $sum: '$amount' },
        },
      },
    ]);

    const statMap = new Map(jobStats.map((s) => [s._id.toString(), s]));

    const enriched = techs.map((t) => {
      const obj = t.toObject();
      const s = statMap.get(t._id.toString());
      return {
        ...obj,
        completedJobs: s?.completedJobs || 0,
        totalEarnings: s?.totalEarnings || 0,
      };
    });

    res.json({
      success: true,
      message: 'Technicians fetched',
      data: {
        technicians: enriched,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get single technician's order history for admin review
 * @route   GET /api/admin/technicians/:id/orders
 * @access  Private (Admin)
 */
export const getTechnicianOrderHistory = async (req, res, next) => {
  try {
    const orders = await Order.find({ technician: req.params.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('user', 'name phone')
      .populate('serviceItem', 'name');

    res.json({
      success: true,
      message: 'Technician order history fetched',
      data: orders,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all orders with filters and pagination
 * @route   GET /api/admin/orders
 * @access  Private (Admin)
 */
export const getOrders = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(1000, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.serviceItem) filter.serviceItem = req.query.serviceItem;
    if (req.query.technician) filter.technician = req.query.technician;

    if (req.query.startDate || req.query.endDate) {
      filter.createdAt = {};
      if (req.query.startDate) {
        filter.createdAt.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        const end = new Date(req.query.endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [
        { itemName: regex },
        { model: regex },
        { complaint: regex },
        { customerAddress: regex },
      ];
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'name email phone')
        .populate('technician', 'name email phone averageRating')
        .populate('serviceItem', 'name icon'),
      Order.countDocuments(filter),
    ]);

    res.json({
      success: true,
      message: 'Orders fetched',
      data: {
        orders,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Block or unblock a user or technician
 * @route   PUT /api/admin/users/:id/block
 * @access  Private (Admin)
 */
export const toggleBlockUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot block your own admin account',
        data: null,
      });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        data: null,
      });
    }

    const nextActive =
      req.body.isActive !== undefined
        ? Boolean(req.body.isActive)
        : !user.isActive;
    user.isActive = nextActive;
    if (!nextActive && user.role === 'technician') {
      user.isAvailable = false;
    }
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message: `User ${nextActive ? 'unblocked' : 'blocked'} successfully`,
      data: user,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a user or technician
 * @route   DELETE /api/admin/users/:id
 * @access  Private (Admin)
 */
export const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own admin account',
        data: null,
      });
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
        data: null,
      });
    }

    res.json({
      success: true,
      message: 'User deleted successfully',
      data: null,
    });
  } catch (err) {
    next(err);
  }
};
