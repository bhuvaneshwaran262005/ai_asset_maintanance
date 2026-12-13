import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    alternatePhone: {
      type: String,
      default: '',
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    landmark: {
      type: String,
      default: '',
      trim: true,
      maxlength: [150, 'Landmark cannot exceed 150 characters'],
    },
    city: {
      type: String,
      default: '',
      trim: true,
      maxlength: [80, 'City cannot exceed 80 characters'],
    },
    pincode: {
      type: String,
      default: '',
      trim: true,
      maxlength: [20, 'PIN code cannot exceed 20 characters'],
    },
    propertyType: {
      type: String,
      enum: ['home', 'apartment', 'office', 'shop'],
      default: 'home',
    },
    preferredTimeSlot: {
      type: String,
      enum: ['anytime', 'morning', 'afternoon', 'evening'],
      default: 'anytime',
    },
    role: {
      type: String,
      enum: ['admin', 'technician', 'user'],
      default: 'user',
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        default: [0, 0],
        validate: {
          validator: (coords) =>
            Array.isArray(coords) &&
            coords.length === 2 &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90,
          message: 'Location coordinates must be valid [lng, lat]',
        },
      },
    },
    serviceItems: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ServiceItem',
      },
    ],
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    experience: {
      type: Number,
      default: 0,
      min: [0, 'Experience cannot be negative'],
    },
    bio: {
      type: String,
      default: '',
      maxlength: [500, 'Bio cannot exceed 500 characters'],
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalRatings: {
      type: Number,
      default: 0,
    },
    savedDevices: [
      {
        serviceItem: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'ServiceItem',
          required: true,
        },
        itemName: {
          type: String,
          required: true,
          trim: true,
        },
        brandModel: {
          type: String,
          required: true,
          trim: true,
        },
        serialNumber: {
          type: String,
          default: '',
          trim: true,
        },
        warrantyUntil: {
          type: Date,
        },
        notes: {
          type: String,
          default: '',
          trim: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    resetPasswordToken: {
      type: String,
      select: false,
    },
    resetPasswordExpire: {
      type: Date,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ location: '2dsphere' });
userSchema.index({ role: 1, isActive: 1, isAvailable: 1 });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;
