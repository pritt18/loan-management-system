import mongoose from 'mongoose';
import { EMI_STATUS } from '../config/constants.js';

const installmentSchema = new mongoose.Schema({
  installmentNumber: {
    type: Number,
    required: true,
  },
  dueDate: {
    type: Date,
    required: true,
  },
  emiAmount: {
    type: Number,
    required: true,
  },
  principal: {
    type: Number,
    required: true,
  },
  interest: {
    type: Number,
    required: true,
  },
  remainingBalance: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: Object.values(EMI_STATUS),
    default: EMI_STATUS.PENDING,
  },
  paidAt: {
    type: Date,
    default: null,
  },
  remarks: {
    type: String,
    default: '',
  },
});

const repaymentScheduleSchema = new mongoose.Schema(
  {
    applicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LoanApplication',
      required: true,
      unique: true,
      index: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    loanAmount: {
      type: Number,
      required: true,
    },
    annualInterestRate: {
      type: Number,
      required: true,
    },
    tenureMonths: {
      type: Number,
      required: true,
    },
    monthlyEmi: {
      type: Number,
      required: true,
    },
    totalInterest: {
      type: Number,
      required: true,
    },
    totalPayable: {
      type: Number,
      required: true,
    },
    installments: [installmentSchema],
  },
  {
    timestamps: true,
  }
);

export const RepaymentSchedule = mongoose.model('RepaymentSchedule', repaymentScheduleSchema);
