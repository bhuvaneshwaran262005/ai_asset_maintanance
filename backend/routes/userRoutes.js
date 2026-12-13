import express from 'express';
import { body } from 'express-validator';
import {
  updateProfile,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getSavedDevices,
  addSavedDevice,
  deleteSavedDevice,
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

router.use(protect);

router.put(
  '/profile',
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty'),
    body('phone').optional().trim().notEmpty().withMessage('Phone cannot be empty'),
    body('address').optional().trim().notEmpty().withMessage('Address cannot be empty'),
  ],
  validate,
  updateProfile
);

router.get('/notifications', getNotifications);
router.put('/notifications/read-all', markAllNotificationsRead);
router.put('/notifications/:id/read', markNotificationRead);

router.get('/devices', getSavedDevices);
router.post(
  '/devices',
  [
    body('serviceItem').notEmpty().withMessage('Service item is required'),
    body('brandModel').trim().notEmpty().withMessage('Brand & model is required'),
  ],
  validate,
  addSavedDevice
);
router.delete('/devices/:deviceId', deleteSavedDevice);

export default router;
