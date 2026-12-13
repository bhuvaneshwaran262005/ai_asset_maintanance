import express from 'express';
import { body } from 'express-validator';
import {
  getItems,
  createItem,
  updateItem,
  deleteItem,
} from '../controllers/itemController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.get('/', getItems);

router.post(
  '/',
  protect,
  authorize('admin'),
  [body('name').trim().notEmpty().withMessage('Service item name is required')],
  validate,
  createItem
);

router.put('/:id', protect, authorize('admin'), updateItem);
router.delete('/:id', protect, authorize('admin'), deleteItem);

export default router;
