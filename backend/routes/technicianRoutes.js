import express from 'express';
import {
  getIncomingRequests,
  getTechnicianOrders,
  getTechnicianEarnings,
  updateAvailability,
  updateLocation,
  updateTechnicianProfile,
} from '../controllers/technicianController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(protect, authorize('technician'));

router.get('/requests', getIncomingRequests);
router.get('/orders', getTechnicianOrders);
router.get('/earnings', getTechnicianEarnings);
router.put('/availability', updateAvailability);
router.put('/location', updateLocation);
router.put('/profile', updateTechnicianProfile);

export default router;
