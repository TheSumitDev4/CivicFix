import mongoose from 'mongoose';
import { CATEGORIES, STATUSES, ROLES } from '../config/constants.js';

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: STATUSES,
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    department: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    updatedByName: {
      type: String,
      trim: true,
      default: '',
    },
    updatedByRole: {
      type: String,
      enum: Object.values(ROLES),
      required: true,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const complaintSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Complaint title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Complaint description is required'],
      trim: true,
      minlength: [15, 'Description must be at least 15 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: CATEGORIES,
        message: 'Invalid civic issue category',
      },
      index: true,
    },
    area: {
      type: String,
      required: [true, 'Area or neighborhood is required'],
      trim: true,
      minlength: [2, 'Area must be at least 2 characters'],
      maxlength: [120, 'Area cannot exceed 120 characters'],
      index: true,
    },
    address: {
      type: String,
      required: [true, 'Street address or location details are required'],
      trim: true,
      minlength: [5, 'Address must be at least 5 characters'],
      maxlength: [300, 'Address cannot exceed 300 characters'],
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    imagePublicId: {
      type: String,
      trim: true,
      default: '',
      select: false,
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'Submitted',
      index: true,
    },
    department: {
      type: String,
      trim: true,
      maxlength: [120, 'Department name cannot exceed 120 characters'],
      default: '',
      index: true,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: [1500, 'Resolution notes cannot exceed 1500 characters'],
      default: '',
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: [1000, 'Rejection reason cannot exceed 1000 characters'],
      default: '',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    upvotes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    upvoteCount: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

complaintSchema.index({ title: 'text', description: 'text', area: 'text', address: 'text' });
complaintSchema.index({ createdAt: -1 });

const Complaint = mongoose.model('Complaint', complaintSchema);

export default Complaint;
