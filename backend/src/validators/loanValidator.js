import { z } from 'zod';
import { LOAN_TYPES, EMPLOYMENT_TYPES, APPLICATION_STATUS, EMI_STATUS } from '../config/constants.js';

export const saveDraftSchema = z.object({
  currentStep: z.number().min(1).max(5).optional(),
  personalDetails: z
    .object({
      fullName: z.string().optional(),
      dateOfBirth: z.string().optional().nullable(),
      panNumber: z.string().optional(),
      phone: z.string().optional(),
      address: z
        .object({
          street: z.string().optional(),
          city: z.string().optional(),
          state: z.string().optional(),
          pincode: z.string().optional(),
        })
        .optional(),
    })
    .optional(),
  loanDetails: z
    .object({
      loanType: z.enum([LOAN_TYPES.PERSONAL, LOAN_TYPES.HOME, LOAN_TYPES.VEHICLE, LOAN_TYPES.BUSINESS]).optional(),
      amount: z.number().min(0).optional(),
      tenureMonths: z.number().min(1).max(360).optional(),
      purpose: z.string().optional(),
    })
    .optional(),
  incomeDetails: z
    .object({
      monthlyIncome: z.number().min(0).optional(),
      employmentType: z.enum([EMPLOYMENT_TYPES.SALARIED, EMPLOYMENT_TYPES.SELF_EMPLOYED, EMPLOYMENT_TYPES.BUSINESS, EMPLOYMENT_TYPES.OTHER]).optional(),
      employerOrBusinessName: z.string().optional(),
      existingMonthlyDebts: z.number().min(0).optional(),
    })
    .optional(),
});

export const submitApplicationSchema = z.object({
  personalDetails: z.object({
    fullName: z.string().min(2, 'Full name is required'),
    dateOfBirth: z.string().min(1, 'Date of birth is required'),
    panNumber: z.string().min(10, 'Valid PAN number is required'),
    phone: z.string().min(10, 'Valid phone number is required'),
    address: z.object({
      street: z.string().min(1, 'Street address is required'),
      city: z.string().min(1, 'City is required'),
      state: z.string().min(1, 'State is required'),
      pincode: z.string().min(1, 'Postal code is required'),
    }),
  }),
  loanDetails: z.object({
    loanType: z.enum([LOAN_TYPES.PERSONAL, LOAN_TYPES.HOME, LOAN_TYPES.VEHICLE, LOAN_TYPES.BUSINESS]),
    amount: z.number().min(10000, 'Loan amount must be at least ₹10,000'),
    tenureMonths: z.number().min(3, 'Tenure must be at least 3 months').max(360),
    purpose: z.string().min(3, 'Loan purpose is required'),
  }),
  incomeDetails: z.object({
    monthlyIncome: z.number().min(1000, 'Monthly income is required'),
    employmentType: z.enum([EMPLOYMENT_TYPES.SALARIED, EMPLOYMENT_TYPES.SELF_EMPLOYED, EMPLOYMENT_TYPES.BUSINESS, EMPLOYMENT_TYPES.OTHER]),
    employerOrBusinessName: z.string().min(1, 'Employer or business name is required'),
    existingMonthlyDebts: z.number().min(0).default(0),
  }),
});

export const officerReviewSchema = z.object({
  recommendation: z.enum(['RECOMMENDED_APPROVAL', 'RECOMMENDED_REJECTION', 'MORE_INFO_NEEDED']),
  notes: z.string().min(5, 'Review notes/remarks are required (minimum 5 characters)'),
});

export const adminDecisionSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
  remarks: z.string().min(3, 'Decision remarks are required'),
});

export const moreInfoResponseSchema = z.object({
  response: z.string().min(5, 'Response text is required'),
});

export const updateEmiStatusSchema = z.object({
  status: z.enum([EMI_STATUS.PENDING, EMI_STATUS.PAID, EMI_STATUS.OVERDUE]),
  remarks: z.string().optional(),
});
