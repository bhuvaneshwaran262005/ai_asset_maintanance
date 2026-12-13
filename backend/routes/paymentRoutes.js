import express from 'express';
import { body } from 'express-validator';
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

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

export default router;
