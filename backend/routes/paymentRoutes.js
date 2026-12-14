import express from 'express';
import { body } from 'express-validator';
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  syncRazorpayPayment,
  razorpayCallback,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.post('/razorpay/callback', razorpayCallback);

router.use(protect);

router.post(
  '/razorpay/create-order',
  [body('orderId').notEmpty().withMessage('orderId is required')],
  validate,
  createRazorpayOrder
);

router.post(
  '/razorpay/verify',
  [
    body('orderId').notEmpty().withMessage('orderId is required'),
    body('razorpay_order_id')
      .notEmpty()
      .withMessage('razorpay_order_id is required'),
    body('razorpay_payment_id')
      .notEmpty()
      .withMessage('razorpay_payment_id is required'),
  ],
  validate,
  verifyRazorpayPayment
);

router.post('/razorpay/sync/:orderId', syncRazorpayPayment);

export default router;
