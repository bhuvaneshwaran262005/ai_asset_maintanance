import express from 'express';
import { body } from 'express-validator';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  reviewOrder,
} from '../controllers/orderController.js';
import {
  acceptOrder,
  rejectOrder,
  markReached,
  startService,
  completeService,
} from '../controllers/technicianController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.use(protect);

// User endpoints
router.post(
  '/',
  authorize('user'),
  [
    body('serviceItem').notEmpty().withMessage('Service item is required'),
    body('model').trim().notEmpty().withMessage('Device model is required'),
    body('complaint')
      .trim()
      .notEmpty()
      .withMessage('Complaint description is required'),
    body('customerPhone').trim().notEmpty().withMessage('Phone number is required'),
    body('customerAddress').trim().notEmpty().withMessage('Address is required'),
  ],
  validate,
  createOrder
);

router.get('/my', authorize('user'), getMyOrders);
router.put('/:id/cancel', authorize('user'), cancelOrder);
router.post(
  '/:id/review',
  authorize('user'),
  [
    body('rating')
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating must be between 1 and 5'),
  ],
  validate,
  reviewOrder
);

// Technician workflow endpoints on orders
router.put('/:id/accept', authorize('technician'), acceptOrder);
router.put('/:id/reject', authorize('technician'), rejectOrder);
router.put('/:id/reached', authorize('technician'), markReached);
router.put('/:id/start', authorize('technician'), startService);
router.put(
  '/:id/complete',
  authorize('technician'),
  [
    body('amount')
      .isFloat({ min: 0.01 })
      .withMessage('Amount must be greater than 0'),
    body('paymentMethod')
      .isIn(['cash', 'upi', 'card'])
      .withMessage('Payment method must be cash, upi, or card'),
  ],
  validate,
  completeService
);

// Shared order detail (owner, assigned technician, or admin)
router.get('/:id', getOrderById);

export default router;
