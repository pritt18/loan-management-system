import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LoanApplication',
      default: null,
    },
    type: {
      type: String,
      enum: ['STATUS_CHANGE', 'DOCUMENT_REQUEST', 'APPROVAL', 'REJECTION', 'EMI_DUE', 'SYSTEM'],
      default: 'STATUS_CHANGE',
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    channel: {
      type: String,
      enum: ['IN_APP', 'EMAIL_SIMULATION', 'SMS_SIMULATION'],
      default: 'EMAIL_SIMULATION',
    },
  },
  {
    timestamps: true,
  }
);

export const Notification = mongoose.model('Notification', notificationSchema);
