import express from 'express';
import {
  getStats,
  getUsers,
  getTechnicians,
  getTechnicianOrderHistory,
  getOrders,
  toggleBlockUser,
  deleteUser,
} from '../controllers/adminController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/stats', getStats);
router.get('/users', getUsers);
router.get('/technicians', getTechnicians);
router.get('/technicians/:id/orders', getTechnicianOrderHistory);
router.get('/orders', getOrders);
router.put('/users/:id/block', toggleBlockUser);
router.delete('/users/:id', deleteUser);

export default router;
