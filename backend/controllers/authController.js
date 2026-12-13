import crypto from 'crypto';
import User from '../models/User.js';
import ServiceItem from '../models/ServiceItem.js';
import generateToken from '../utils/generateToken.js';

export const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  alternatePhone: user.alternatePhone || '',
  address: user.address,
  landmark: user.landmark || '',
  city: user.city || '',
  pincode: user.pincode || '',
  propertyType: user.propertyType || 'home',
  preferredTimeSlot: user.preferredTimeSlot || 'anytime',
  role: user.role,
  location: user.location,
  serviceItems: user.serviceItems,
  isAvailable: user.isAvailable,
  isActive: user.isActive,
  experience: user.experience,
  bio: user.bio,
  averageRating: user.averageRating,
  totalRatings: user.totalRatings,
  savedDevices: user.savedDevices || [],
  createdAt: user.createdAt,
});

export const register = async (req, res, next) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      alternatePhone,
      address,
      landmark,
      city,
      pincode,
      propertyType,
      preferredTimeSlot,
      role: requestedRole,
      location,
      serviceItems,
      experience,
      bio,
    } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
        data: null,
      });
    }

    const userCount = await User.countDocuments();
    let assignedRole = 'user';

    if (userCount === 0) {
      assignedRole = 'admin';
    } else {
      if (requestedRole === 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Self-registration as admin is not allowed',
          data: null,
        });
      }
      assignedRole = requestedRole === 'technician' ? 'technician' : 'user';
    }

    let geoLocation = { type: 'Point', coordinates: [0, 0] };
    if (
      location &&
      Array.isArray(location.coordinates) &&
      location.coordinates.length === 2
    ) {
      const [lng, lat] = location.coordinates.map(Number);
      if (Number.isNaN(lng) || Number.isNaN(lat)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid location coordinates',
          data: null,
        });
      }
      geoLocation = { type: 'Point', coordinates: [lng, lat] };
    } else if (assignedRole === 'technician') {
      return res.status(400).json({
        success: false,
        message: 'Technicians must provide their location coordinates',
        data: null,
      });
    }

    let validatedItems = [];
    if (assignedRole === 'technician') {
      if (!Array.isArray(serviceItems) || serviceItems.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Technicians must select at least one service item',
          data: null,
        });
      }
      const foundItems = await ServiceItem.find({
        _id: { $in: serviceItems },
        isActive: true,
      }).select('_id');

      if (foundItems.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Selected service items are invalid or inactive',
          data: null,
        });
      }
      validatedItems = foundItems.map((item) => item._id);
    }

    const user = await User.create({
      name,
      email,
      password,
      phone,
      alternatePhone: alternatePhone || '',
      address,
      landmark: landmark || '',
      city: city || '',
      pincode: pincode || '',
      propertyType: propertyType || 'home',
      preferredTimeSlot: preferredTimeSlot || 'anytime',
      role: assignedRole,
      location: geoLocation,
      serviceItems: validatedItems,
      experience: assignedRole === 'technician' ? Number(experience) || 0 : 0,
      bio: assignedRole === 'technician' ? bio || '' : '',
    });

    await user.populate('serviceItems', 'name icon');
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message:
        assignedRole === 'admin'
          ? 'First account registered as Administrator'
          : 'Registration successful',
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() })
      .select('+password')
      .populate('serviceItems', 'name icon');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        data: null,
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been blocked by an administrator',
        data: null,
      });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res) => {
  res.json({
    success: true,
    message: 'User profile fetched',
    data: sanitizeUser(req.user),
  });
};

export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.json({
        success: true,
        message:
          'If an account with that email exists, a reset token has been generated.',
        data: null,
      });
    }

    const rawToken = crypto.randomBytes(20).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpire = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    res.json({
      success: true,
      message:
        'If an account with that email exists, password reset instructions have been issued.',
      data: null,
    });
  } catch (err) {
    next(err);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const hashedToken = crypto
      .createHash('sha256')
      .update(req.params.token)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: new Date() },
    }).select('+password');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired password reset token',
        data: null,
      });
    }

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Password has been reset successfully. You may now log in.',
      data: null,
    });
  } catch (err) {
    next(err);
  }
};
