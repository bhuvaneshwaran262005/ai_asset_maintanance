import User from '../models/User.js';
import ServiceItem from '../models/ServiceItem.js';
import Notification from '../models/Notification.js';
import { sanitizeUser } from './authController.js';

export const updateProfile = async (req, res, next) => {
  try {
    const {
      name,
      phone,
      alternatePhone,
      address,
      landmark,
      city,
      pincode,
      propertyType,
      preferredTimeSlot,
      location,
    } = req.body;
    const updates = {};

    if (name !== undefined) updates.name = name;
    if (phone !== undefined) updates.phone = phone;
    if (alternatePhone !== undefined) updates.alternatePhone = alternatePhone;
    if (address !== undefined) updates.address = address;
    if (landmark !== undefined) updates.landmark = landmark;
    if (city !== undefined) updates.city = city;
    if (pincode !== undefined) updates.pincode = pincode;
    if (propertyType !== undefined) updates.propertyType = propertyType;
    if (preferredTimeSlot !== undefined) updates.preferredTimeSlot = preferredTimeSlot;
    if (
      location &&
      Array.isArray(location.coordinates) &&
      location.coordinates.length === 2
    ) {
      updates.location = {
        type: 'Point',
        coordinates: location.coordinates.map(Number),
      };
    }

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).populate('serviceItems', 'name icon');

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: sanitizeUser(updatedUser),
    });
  } catch (err) {
    next(err);
  }
};

export const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({
      recipient: req.user._id,
      isActive: true,
    })
      .sort({ createdAt: -1 })
      .limit(30);

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isActive: true,
      isRead: false,
    });

    res.json({
      success: true,
      message: 'Notifications fetched',
      data: { notifications, unreadCount },
    });
  } catch (err) {
    next(err);
  }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { isRead: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
        data: null,
      });
    }

    res.json({
      success: true,
      message: 'Notification marked as read',
      data: notification,
    });
  } catch (err) {
    next(err);
  }
};

export const markAllNotificationsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true }
    );

    res.json({
      success: true,
      message: 'All notifications marked as read',
      data: null,
    });
  } catch (err) {
    next(err);
  }
};

export const getSavedDevices = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select('savedDevices')
      .populate('savedDevices.serviceItem', 'name image');

    res.json({
      success: true,
      message: 'Saved devices fetched',
      data: user?.savedDevices || [],
    });
  } catch (err) {
    next(err);
  }
};

export const addSavedDevice = async (req, res, next) => {
  try {
    const { serviceItem, brandModel, serialNumber, warrantyUntil, notes } =
      req.body;

    const itemDoc = await ServiceItem.findById(serviceItem);
    if (!itemDoc) {
      return res.status(404).json({
        success: false,
        message: 'Service item not found',
        data: null,
      });
    }

    const deviceEntry = {
      serviceItem: itemDoc._id,
      itemName: itemDoc.name,
      brandModel,
      serialNumber: serialNumber || '',
      warrantyUntil: warrantyUntil ? new Date(warrantyUntil) : undefined,
      notes: notes || '',
    };

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $push: { savedDevices: deviceEntry } },
      { new: true, runValidators: true }
    )
      .select('savedDevices')
      .populate('savedDevices.serviceItem', 'name image');

    res.status(201).json({
      success: true,
      message: 'Device added to My Devices',
      data: updatedUser.savedDevices,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteSavedDevice = async (req, res, next) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $pull: { savedDevices: { _id: req.params.deviceId } } },
      { new: true }
    )
      .select('savedDevices')
      .populate('savedDevices.serviceItem', 'name image');

    res.json({
      success: true,
      message: 'Device removed from My Devices',
      data: updatedUser.savedDevices,
    });
  } catch (err) {
    next(err);
  }
};
