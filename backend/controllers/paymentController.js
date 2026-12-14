import crypto from 'crypto';
import Order from '../models/Order.js';
import Notification from '../models/Notification.js';
import { getIO } from '../config/socket.js';

const hasLiveRazorpayKeys = () =>
  Boolean(
    process.env.RAZORPAY_KEY_ID &&
      process.env.RAZORPAY_KEY_SECRET &&
      process.env.RAZORPAY_KEY_ID.trim() !== '' &&
      process.env.RAZORPAY_KEY_SECRET.trim() !== ''
  );

const getRazorpayAuthHeader = () => {
  const keyId = process.env.RAZORPAY_KEY_ID.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET.trim();
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
};

const canPayOrCollect = (order, userId) => {
  const uid = userId.toString();
  const isUser =
    order.user?._id?.toString() === uid || order.user?.toString() === uid;
  const isTech =
    order.technician?._id?.toString() === uid ||
    order.technician?.toString() === uid;
  return { isUser, isTech, allowed: isUser || isTech };
};

const populateOrderForClient = async (orderId) =>
  Order.findById(orderId)
    .populate('user', 'name email phone address')
    .populate(
      'technician',
      'name phone experience bio averageRating totalRatings location'
    )
    .populate('serviceItem', 'name image');

const finalizeRazorpayPayment = async ({
  order,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  amount,
  serviceNotes,
  upiId,
  actorId,
}) => {
  if (order.paymentStatus === 'paid' && order.razorpayPaymentId === razorpayPaymentId) {
    return populateOrderForClient(order._id);
  }

  const finalAmount = Number(amount || order.amount);
  const wasInProgress = order.status === 'in_progress';
  const now = new Date();

  if (finalAmount > 0) {
    order.amount = finalAmount;
  }
  order.paymentMethod = 'upi';
  order.paymentStatus = 'paid';
  order.razorpayOrderId = razorpayOrderId || order.razorpayOrderId;
  order.razorpayPaymentId = razorpayPaymentId;
  order.razorpaySignature = razorpaySignature || 'verified';

  if (serviceNotes !== undefined && serviceNotes !== '') {
    order.serviceNotes = serviceNotes;
  } else if (upiId && !order.serviceNotes) {
    order.serviceNotes = `Paid via Razorpay UPI (${upiId})`;
  }

  if (wasInProgress) {
    order.status = 'completed';
    order.completedAt = now;
    order.statusHistory.push({ status: 'completed', at: now });
  }

  await order.save();

  const io = getIO();
  const userIdStr = order.user?._id?.toString() || order.user?.toString();
  const techIdStr = order.technician?._id?.toString() || order.technician?.toString();

  await Notification.create({
    recipient: order.user?._id || order.user,
    order: order._id,
    type: 'order_status',
    message: `UPI Payment of ₹${order.amount} confirmed via Razorpay (${razorpayPaymentId}).`,
    isActive: true,
  });

  if (techIdStr && (!actorId || actorId.toString() !== techIdStr)) {
    await Notification.create({
      recipient: order.technician?._id || order.technician,
      order: order._id,
      type: 'order_status',
      message: `Customer completed Razorpay UPI payment of ₹${order.amount} for ${order.itemName}.`,
      isActive: true,
    });
  }

  if (io) {
    const eventPayload = {
      orderId: order._id.toString(),
      status: order.status,
      amount: order.amount,
      paymentMethod: 'upi',
      paymentStatus: 'paid',
      razorpayPaymentId: order.razorpayPaymentId,
      serviceNotes: order.serviceNotes,
      completedAt: order.completedAt,
    };

    if (userIdStr) {
      io.to(userIdStr).emit('order_status_updated', eventPayload);
      io.to(userIdStr).emit('payment_completed', eventPayload);
    }
    if (techIdStr) {
      io.to(techIdStr).emit('payment_completed', eventPayload);
    }
    io.to('admins').emit('admin_order_updated', {
      orderId: order._id.toString(),
      status: order.status,
      paymentStatus: 'paid',
    });
  }

  return populateOrderForClient(order._id);
};

export const createRazorpayOrder = async (req, res, next) => {
  try {
    const { orderId, amount, serviceNotes } = req.body;
    const order = await Order.findById(orderId).populate('user', 'name email phone');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Service order not found',
        data: null,
      });
    }

    const { allowed } = canPayOrCollect(order, req.user._id);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized for this order payment',
        data: null,
      });
    }

    if (order.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'This order is already paid',
        data: null,
      });
    }

    if (!['in_progress', 'completed'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: 'Payment can only be initiated when service is in progress or completed',
        data: null,
      });
    }

    const payableAmount = Number(amount || order.amount);
    if (!payableAmount || payableAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Valid payable amount greater than 0 is required',
        data: null,
      });
    }

    if (!order.amount || order.amount <= 0) {
      order.amount = payableAmount;
    }
    if (serviceNotes !== undefined && serviceNotes !== '') {
      order.serviceNotes = serviceNotes;
    }

    const amountInPaise = Math.round(payableAmount * 100);

    if (hasLiveRazorpayKeys()) {
      const keyId = process.env.RAZORPAY_KEY_ID.trim();
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: getRazorpayAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountInPaise,
          currency: 'INR',
          receipt: `ord_${order._id.toString().slice(-12)}`,
          notes: {
            serviceOrderId: order._id.toString(),
            itemName: order.itemName,
          },
        }),
      });

      const rzpData = await rzpRes.json();
      if (!rzpRes.ok) {
        return res.status(502).json({
          success: false,
          message: rzpData?.error?.description || 'Failed to create Razorpay order',
          data: null,
        });
      }

      order.razorpayOrderId = rzpData.id;
      await order.save();

      return res.json({
        success: true,
        message: 'Razorpay UPI order created',
        data: {
          mode: 'razorpay',
          keyId,
          razorpayOrderId: rzpData.id,
          amount: rzpData.amount,
          currency: rzpData.currency,
          customer: {
            name: order.user?.name || '',
            email: order.user?.email || '',
            contact: order.customerPhone || order.user?.phone || '',
          },
        },
      });
    }

    const demoOrderId = `order_demo_${crypto.randomBytes(6).toString('hex')}`;
    order.razorpayOrderId = demoOrderId;
    await order.save();

    return res.json({
      success: true,
      message: 'Razorpay UPI test order created (sandbox mode)',
      data: {
        mode: 'demo',
        keyId: null,
        razorpayOrderId: demoOrderId,
        amount: amountInPaise,
        currency: 'INR',
        customer: {
          name: order.user?.name || '',
          email: order.user?.email || '',
          contact: order.customerPhone || order.user?.phone || '',
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

export const verifyRazorpayPayment = async (req, res, next) => {
  try {
    const {
      orderId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      amount,
      serviceNotes,
      upiId,
    } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Service order not found',
        data: null,
      });
    }

    const { allowed } = canPayOrCollect(order, req.user._id);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to verify payment for this order',
        data: null,
      });
    }

    const isDemoOrder =
      typeof razorpay_order_id === 'string' &&
      razorpay_order_id.startsWith('order_demo_') &&
      !hasLiveRazorpayKeys();

    if (isDemoOrder) {
      if (order.razorpayOrderId !== razorpay_order_id) {
        return res.status(400).json({
          success: false,
          message: 'Razorpay demo order mismatch',
          data: null,
        });
      }
    } else {
      if (!hasLiveRazorpayKeys()) {
        return res.status(400).json({
          success: false,
          message: 'Razorpay keys are not configured on the server',
          data: null,
        });
      }
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET.trim())
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      if (expectedSignature !== razorpay_signature) {
        return res.status(400).json({
          success: false,
          message: 'Razorpay payment signature verification failed',
          data: null,
        });
      }
    }

    const finalAmount = Number(amount || order.amount);
    if (!finalAmount || finalAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment amount',
        data: null,
      });
    }

    const populated = await finalizeRazorpayPayment({
      order,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature || 'demo_verified',
      amount: finalAmount,
      serviceNotes,
      upiId,
      actorId: req.user._id,
    });

    res.json({
      success: true,
      message: 'Razorpay UPI payment verified and recorded!',
      data: populated,
    });
  } catch (err) {
    next(err);
  }
};

export const syncRazorpayPayment = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Service order not found',
        data: null,
      });
    }

    const { allowed } = canPayOrCollect(order, req.user._id);
    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to check payment status for this order',
        data: null,
      });
    }

    if (order.paymentStatus === 'paid') {
      const populated = await populateOrderForClient(order._id);
      return res.json({
        success: true,
        message: 'Payment already confirmed',
        data: { paid: true, order: populated },
      });
    }

    if (
      !hasLiveRazorpayKeys() ||
      !order.razorpayOrderId ||
      order.razorpayOrderId.startsWith('order_demo_')
    ) {
      const populated = await populateOrderForClient(order._id);
      return res.json({
        success: true,
        message: 'Payment not completed yet',
        data: { paid: false, order: populated },
      });
    }

    const rzpRes = await fetch(
      `https://api.razorpay.com/v1/orders/${order.razorpayOrderId}/payments`,
      {
        headers: { Authorization: getRazorpayAuthHeader() },
      }
    );
    const rzpData = await rzpRes.json();

    if (!rzpRes.ok) {
      return res.status(502).json({
        success: false,
        message: rzpData?.error?.description || 'Failed to check Razorpay status',
        data: null,
      });
    }

    const payments = rzpData?.items || [];
    let paidItem = payments.find((p) => p.status === 'captured');

    if (!paidItem) {
      const authorizedItem = payments.find((p) => p.status === 'authorized');
      if (authorizedItem) {
        const capRes = await fetch(
          `https://api.razorpay.com/v1/payments/${authorizedItem.id}/capture`,
          {
            method: 'POST',
            headers: {
              Authorization: getRazorpayAuthHeader(),
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              amount: authorizedItem.amount,
              currency: authorizedItem.currency || 'INR',
            }),
          }
        );
        if (capRes.ok) {
          paidItem = await capRes.json();
        }
      }
    }

    if (!paidItem) {
      const populated = await populateOrderForClient(order._id);
      return res.json({
        success: true,
        message: 'Payment pending',
        data: { paid: false, order: populated },
      });
    }

    const populated = await finalizeRazorpayPayment({
      order,
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: paidItem.id,
      razorpaySignature: 'synced_via_razorpay_api',
      amount: paidItem.amount ? paidItem.amount / 100 : order.amount,
      upiId: paidItem.vpa || '',
      actorId: req.user._id,
    });

    return res.json({
      success: true,
      message: 'Razorpay UPI payment synced and confirmed!',
      data: { paid: true, order: populated },
    });
  } catch (err) {
    next(err);
  }
};

export const razorpayCallback = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body || {};
    const { orderId, returnTo, clientOrigin } = req.query;

    const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean);

    const safeOrigin =
      clientOrigin && configuredOrigins.includes(clientOrigin.replace(/\/+$/, ''))
        ? clientOrigin.replace(/\/+$/, '')
        : configuredOrigins[0];

    const safePath =
      typeof returnTo === 'string' && returnTo.startsWith('/')
        ? returnTo
        : `/orders/${orderId}`;

    if (
      !hasLiveRazorpayKeys() ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.redirect(`${safeOrigin}${safePath}?payment=failed`);
    }

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET.trim())
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== razorpay_signature) {
      return res.redirect(`${safeOrigin}${safePath}?payment=failed`);
    }

    const order = await Order.findOne({
      $or: [{ _id: orderId }, { razorpayOrderId: razorpay_order_id }],
    });

    if (!order) {
      return res.redirect(`${safeOrigin}${safePath}?payment=failed`);
    }

    await finalizeRazorpayPayment({
      order,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      amount: order.amount,
    });

    return res.redirect(`${safeOrigin}${safePath}?payment=success`);
  } catch (err) {
    next(err);
  }
};
