import mongoose from 'mongoose';
import { APPLICATION_STATUS, LOAN_TYPES, EMPLOYMENT_TYPES, ANNUAL_INTEREST_RATES } from '../config/constants.js';

const documentSchema = new mongoose.Schema({
  documentType: {
    type: String,
    enum: ['ID_PROOF', 'INCOME_PROOF', 'ADDITIONAL_DOC'],
    required: true,
  },
  filename: {
    type: String,
    required: true,
  },
  originalName: {
    type: String,
    required: true,
  },
  path: {
    type: String,
    required: true,
  },
  mimeType: {
    type: String,
    required: true,
  },
  size: {
    type: Number,
    required: true,
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
});

const timelineItemSchema = new mongoose.Schema({
  status: {
    type: String,
    required: true,
  },
  changedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  changedByName: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  remarks: {
    type: String,
    default: '',
  },
});

const moreInfoRequestSchema = new mongoose.Schema({
  requestedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  requestedByName: {
    type: String,
    required: true,
  },
  requestNote: {
    type: String,
    required: true,
  },
  requestedAt: {
    type: Date,
    default: Date.now,
  },
  applicantResponse: {
    type: String,
    default: '',
  },
  responseDate: {
    type: Date,
    default: null,
  },
  additionalDocuments: [documentSchema],
});

const loanApplicationSchema = new mongoose.Schema(
  {
    applicationNumber: {
      type: String,
      unique: true,
      index: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(APPLICATION_STATUS),
      default: APPLICATION_STATUS.DRAFT,
      index: true,
    },
    currentStep: {
      type: Number,
      default: 1,
      min: 1,
      max: 5,
    },

    // Step 1: Personal Details
    personalDetails: {
      fullName: { type: String, trim: true, default: '' },
      dateOfBirth: { type: Date, default: null },
      panNumber: { type: String, trim: true, uppercase: true, default: '' },
      phone: { type: String, trim: true, default: '' },
      address: {
        street: { type: String, trim: true, default: '' },
        city: { type: String, trim: true, default: '' },
        state: { type: String, trim: true, default: '' },
        pincode: { type: String, trim: true, default: '' },
      },
    },

    // Step 2: Loan Details
    loanDetails: {
      loanType: {
        type: String,
        enum: Object.values(LOAN_TYPES),
        default: LOAN_TYPES.PERSONAL,
      },
      amount: { type: Number, default: 0 },
      tenureMonths: { type: Number, default: 12 },
      purpose: { type: String, trim: true, default: '' },
      interestRate: { type: Number, default: ANNUAL_INTEREST_RATES.PERSONAL },
      estimatedEmi: { type: Number, default: 0 },
    },

    // Step 3: Income Details
    incomeDetails: {
      monthlyIncome: { type: Number, default: 0 },
      employmentType: {
        type: String,
        enum: Object.values(EMPLOYMENT_TYPES),
        default: EMPLOYMENT_TYPES.SALARIED,
      },
      employerOrBusinessName: { type: String, trim: true, default: '' },
      existingMonthlyDebts: { type: Number, default: 0 },
    },

    // Step 4: Documents
    documents: [documentSchema],

    // Eligibility Check Summary (Deterministic Rule Engine)
    eligibilityCheck: {
      isEvaluated: { type: Boolean, default: false },
      isEligible: { type: Boolean, default: false },
      verdict: { type: String, default: 'PENDING' },
      score: { type: Number, default: 0 },
      maxScore: { type: Number, default: 100 },
      rulesBreakdown: [
        {
          ruleKey: String,
          ruleName: String,
          passed: Boolean,
          message: String,
          details: mongoose.Schema.Types.Mixed,
        },
      ],
      evaluatedAt: { type: Date, default: null },
      evaluatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    },

    // Officer Recommendation
    officerReview: {
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      reviewedByName: { type: String, default: '' },
      recommendation: {
        type: String,
        enum: ['', 'RECOMMENDED_APPROVAL', 'RECOMMENDED_REJECTION', 'MORE_INFO_NEEDED'],
        default: '',
      },
      notes: { type: String, default: '' },
      reviewedAt: { type: Date, default: null },
    },

    // Admin Decision
    adminReview: {
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      reviewedByName: { type: String, default: '' },
      decision: {
        type: String,
        enum: ['', 'APPROVED', 'REJECTED'],
        default: '',
      },
      remarks: { type: String, default: '' },
      reviewedAt: { type: Date, default: null },
    },

    // More Info Requests & Applicant Responses
    moreInfoRequests: [moreInfoRequestSchema],

    // Complete Audit Trail
    timeline: [timelineItemSchema],
  },
  {
    timestamps: true,
  }
);

// Auto-generate applicationNumber before first save
loanApplicationSchema.pre('save', async function (next) {
  if (!this.applicationNumber) {
    const timestamp = Date.now().toString().slice(-6);
    const random = Math.floor(1000 + Math.random() * 9000);
    this.applicationNumber = `LN-${new Date().getFullYear()}-${timestamp}${random}`;
  }
  next();
});

export const LoanApplication = mongoose.model('LoanApplication', loanApplicationSchema);
