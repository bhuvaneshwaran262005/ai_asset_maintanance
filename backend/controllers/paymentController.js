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

/**
 * Authorize caller as either the order's customer or assigned technician.
 */
const canPayOrCollect = (order, userId) => {
  const uid = userId.toString();
  const isUser = order.user?._id?.toString() === uid || order.user?.toString() === uid;
  const isTech =
    order.technician?._id?.toString() === uid ||
    order.technician?.toString() === uid;
  return { isUser, isTech, allowed: isUser || isTech };
};

/**
 * @desc    Create a Razorpay UPI order (uses Razorpay REST API when keys are set,
 *          or a local test-mode fallback when keys are not configured).
 * @route   POST /api/payments/razorpay/create-order
 * @access  Private (User or Assigned Technician)
 */
export const createRazorpayOrder = async (req, res, next) => {
  try {
    const { orderId, amount } = req.body;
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

    const amountInPaise = Math.round(payableAmount * 100);

    // Real Razorpay REST API integration when credentials are configured
    if (hasLiveRazorpayKeys()) {
      const keyId = process.env.RAZORPAY_KEY_ID.trim();
      const keySecret = process.env.RAZORPAY_KEY_SECRET.trim();
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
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

    // Test/Demo fallback when RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET are empty
    const demoOrderId = `order_demo_${crypto.randomBytes(6).toString('hex')}`;
    order.razorpayOrderId = demoOrderId;
    await order.save();

    return res.json({
      success: true,
      message: 'Razorpay UPI test order created (sandbox mode)',
      data: {
        mode: 'demo',
        keyId: 'rzp_test_demo',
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

/**
 * @desc    Verify Razorpay UPI payment signature and mark order paid (and completed if needed)
 * @route   POST /api/payments/razorpay/verify
 * @access  Private (User or Assigned Technician)
 */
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

    const order = await Order.findById(orderId)
      .populate('user', 'name phone')
      .populate('serviceItem', 'name icon');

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

    const wasInProgress = order.status === 'in_progress';
    const now = new Date();

    order.amount = finalAmount;
    order.paymentMethod = 'upi';
    order.paymentStatus = 'paid';
    order.razorpayOrderId = razorpay_order_id;
    order.razorpayPaymentId = razorpay_payment_id;
    order.razorpaySignature = razorpay_signature || 'demo_verified';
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
    const userRoom = order.user?._id?.toString() || order.user?.toString();
    const techRoom = order.technician?.toString();

    await Notification.create({
      recipient: order.user._id || order.user,
      order: order._id,
      type: 'order_status',
      message: `UPI Payment of ₹${order.amount} confirmed via Razorpay (${razorpay_payment_id}).`,
      isActive: true,
    });

    if (techRoom && req.user._id.toString() !== techRoom) {
      await Notification.create({
        recipient: order.technician,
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

      if (userRoom) {
        io.to(userRoom).emit('order_status_updated', eventPayload);
        io.to(userRoom).emit('payment_completed', eventPayload);
      }
      if (techRoom) {
        io.to(techRoom).emit('payment_completed', eventPayload);
      }
      io.to('admins').emit('admin_order_updated', {
        orderId: order._id.toString(),
        status: order.status,
        paymentStatus: 'paid',
      });
    }

    res.json({
      success: true,
      message: 'Razorpay UPI payment verified and recorded!',
      data: order,
    });
  } catch (err) {
    next(err);
  }
};
