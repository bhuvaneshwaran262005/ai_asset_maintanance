import mongoose from 'mongoose';

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: [
        'pending',
        'accepted',
        'reached',
        'in_progress',
        'completed',
        'cancelled',
        'expired',
      ],
      required: true,
    },
    at: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    technician: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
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
    model: {
      type: String,
      required: [true, 'Device model is required'],
      trim: true,
    },
    specification: {
      type: String,
      default: '',
      trim: true,
    },
    complaint: {
      type: String,
      required: [true, 'Complaint description is required'],
      trim: true,
    },
    customerPhone: {
      type: String,
      required: [true, 'Customer phone is required'],
      trim: true,
    },
    alternatePhone: {
      type: String,
      default: '',
      trim: true,
    },
    customerAddress: {
      type: String,
      required: [true, 'Customer address is required'],
      trim: true,
    },
    landmark: {
      type: String,
      default: '',
      trim: true,
    },
    preferredTimeSlot: {
      type: String,
      enum: ['anytime', 'morning', 'afternoon', 'evening'],
      default: 'anytime',
    },
    propertyType: {
      type: String,
      enum: ['home', 'apartment', 'office', 'shop'],
      default: 'home',
    },
    customerLocation: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number],
        required: true,
      },
    },
    status: {
      type: String,
      enum: [
        'pending',
        'accepted',
        'reached',
        'in_progress',
        'completed',
        'cancelled',
        'expired',
      ],
      default: 'pending',
    },
    amount: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['unpaid', 'paid'],
      default: 'unpaid',
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'card'],
    },
    razorpayOrderId: {
      type: String,
      default: '',
    },
    razorpayPaymentId: {
      type: String,
      default: '',
    },
    razorpaySignature: {
      type: String,
      default: '',
    },
    serviceNotes: {
      type: String,
      default: '',
      trim: true,
    },
    notifiedTechnicians: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    rejectedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    statusHistory: [statusHistorySchema],
    acceptedAt: Date,
    reachedAt: Date,
    startedAt: Date,
    completedAt: Date,
    rating: {
      type: Number,
      min: 1,
      max: 5,
    },
    review: {
      type: String,
      trim: true,
      maxlength: [1000, 'Review cannot exceed 1000 characters'],
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ customerLocation: '2dsphere' });
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ technician: 1, status: 1 });
orderSchema.index({ status: 1, createdAt: -1 });

const Order = mongoose.model('Order', orderSchema);
export default Order;
