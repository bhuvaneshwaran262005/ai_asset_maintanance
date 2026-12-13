import mongoose from 'mongoose';

const serviceItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service item name is required'],
      unique: true,
      trim: true,
      maxlength: [80, 'Item name cannot exceed 80 characters'],
    },
    icon: {
      type: String,
      default: 'wrench',
      trim: true,
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const ServiceItem = mongoose.model('ServiceItem', serviceItemSchema);
export default ServiceItem;
