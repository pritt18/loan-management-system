import { User } from '../models/User.js';
import { LoanApplication } from '../models/LoanApplication.js';
import { RepaymentSchedule } from '../models/RepaymentSchedule.js';
import { AuditLog } from '../models/AuditLog.js';
import { USER_ROLES, APPLICATION_STATUS, LOAN_TYPES, EMPLOYMENT_TYPES, ANNUAL_INTEREST_RATES } from '../config/constants.js';
import { evaluateEligibility } from '../services/eligibilityService.js';
import { generateRepaymentSchedule } from '../services/emiService.js';

export const seedInitialData = async () => {
  try {
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      return;
    }

    console.log('Seeding initial system users and demo applications...');

    // 1. Create Default Users
    const admin = await User.create({
      name: 'Sarah Jenkins (Admin)',
      email: 'admin@lms.local',
      password: 'Password@123',
      role: USER_ROLES.ADMIN,
      phone: '+91 98765 00001',
    });

    const officer = await User.create({
      name: 'David Kumar (Credit Officer)',
      email: 'officer@lms.local',
      password: 'Password@123',
      role: USER_ROLES.LOAN_OFFICER,
      phone: '+91 98765 00002',
    });

    const applicant = await User.create({
      name: 'Rahul Sharma',
      email: 'applicant@lms.local',
      password: 'Password@123',
      role: USER_ROLES.APPLICANT,
      phone: '+91 98765 43210',
    });

    const applicant2 = await User.create({
      name: 'Priya Patel',
      email: 'priya@lms.local',
      password: 'Password@123',
      role: USER_ROLES.APPLICANT,
      phone: '+91 98765 43211',
    });

    // 2. Demo Application 1: SUBMITTED (Ready for Loan Officer review)
    const app1 = new LoanApplication({
      applicant: applicant._id,
      status: APPLICATION_STATUS.SUBMITTED,
      currentStep: 5,
      personalDetails: {
        fullName: 'Rahul Sharma',
        dateOfBirth: new Date('1994-06-15'),
        panNumber: 'ABCDE1234F',
        phone: '+91 98765 43210',
        address: {
          street: 'Flat 402, Green Valley Apts',
          city: 'Bengaluru',
          state: 'Karnataka',
          pincode: '560034',
        },
      },
      loanDetails: {
        loanType: LOAN_TYPES.PERSONAL,
        amount: 300000,
        tenureMonths: 24,
        purpose: 'Home renovation and appliance upgrade',
        interestRate: ANNUAL_INTEREST_RATES.PERSONAL,
        estimatedEmi: 14191,
      },
      incomeDetails: {
        monthlyIncome: 75000,
        employmentType: EMPLOYMENT_TYPES.SALARIED,
        employerOrBusinessName: 'Infosys Limited',
        existingMonthlyDebts: 5000,
      },
      documents: [
        {
          documentType: 'ID_PROOF',
          filename: 'sample_pan_card.png',
          originalName: 'PAN_Card_Rahul.png',
          path: '/uploads/sample_pan.png',
          mimeType: 'image/png',
          size: 145000,
        },
        {
          documentType: 'INCOME_PROOF',
          filename: 'salary_slip_oct2026.pdf',
          originalName: 'Salary_Slip_3Months.pdf',
          path: '/uploads/sample_salary.pdf',
          mimeType: 'application/pdf',
          size: 320000,
        },
      ],
      timeline: [
        {
          status: APPLICATION_STATUS.DRAFT,
          changedBy: applicant._id,
          changedByName: applicant.name,
          role: applicant.role,
          remarks: 'Application draft created',
          timestamp: new Date(Date.now() - 48 * 3600 * 1000),
        },
        {
          status: APPLICATION_STATUS.SUBMITTED,
          changedBy: applicant._id,
          changedByName: applicant.name,
          role: applicant.role,
          remarks: 'Applicant submitted completed application',
          timestamp: new Date(Date.now() - 24 * 3600 * 1000),
        },
      ],
    });
    await app1.save();

    // 3. Demo Application 2: APPROVED with Repayment Schedule
    const app2 = new LoanApplication({
      applicant: applicant2._id,
      status: APPLICATION_STATUS.APPROVED,
      currentStep: 5,
      personalDetails: {
        fullName: 'Priya Patel',
        dateOfBirth: new Date('1990-11-20'),
        panNumber: 'BKLPQ9876M',
        phone: '+91 98765 43211',
        address: {
          street: '12 Silver Oaks Residency, S.G. Highway',
          city: 'Ahmedabad',
          state: 'Gujarat',
          pincode: '380054',
        },
      },
      loanDetails: {
        loanType: LOAN_TYPES.VEHICLE,
        amount: 500000,
        tenureMonths: 36,
        purpose: 'Purchase of electric sedan vehicle',
        interestRate: ANNUAL_INTEREST_RATES.VEHICLE,
        estimatedEmi: 16016,
      },
      incomeDetails: {
        monthlyIncome: 95000,
        employmentType: EMPLOYMENT_TYPES.SALARIED,
        employerOrBusinessName: 'Tata Consultancy Services',
        existingMonthlyDebts: 8000,
      },
      documents: [
        {
          documentType: 'ID_PROOF',
          filename: 'priya_aadhaar.pdf',
          originalName: 'Aadhaar_Priya.pdf',
          path: '/uploads/sample_id.pdf',
          mimeType: 'application/pdf',
          size: 198000,
        },
        {
          documentType: 'INCOME_PROOF',
          filename: 'bank_statement_6m.pdf',
          originalName: 'Bank_Statement_6M.pdf',
          path: '/uploads/sample_income.pdf',
          mimeType: 'application/pdf',
          size: 450000,
        },
      ],
      officerReview: {
        reviewedBy: officer._id,
        reviewedByName: officer.name,
        recommendation: 'RECOMMENDED_APPROVAL',
        notes: 'Low DTI ratio, verified bank credits, excellent salary track record.',
        reviewedAt: new Date(Date.now() - 12 * 3600 * 1000),
      },
      adminReview: {
        reviewedBy: admin._id,
        reviewedByName: admin.name,
        decision: 'APPROVED',
        remarks: 'Approved under prime vehicle loan terms.',
        reviewedAt: new Date(Date.now() - 6 * 3600 * 1000),
      },
      timeline: [
        {
          status: APPLICATION_STATUS.SUBMITTED,
          changedBy: applicant2._id,
          changedByName: applicant2.name,
          role: applicant2.role,
          remarks: 'Submitted',
          timestamp: new Date(Date.now() - 48 * 3600 * 1000),
        },
        {
          status: APPLICATION_STATUS.RECOMMENDED_APPROVAL,
          changedBy: officer._id,
          changedByName: officer.name,
          role: officer.role,
          remarks: 'Officer recommended approval',
          timestamp: new Date(Date.now() - 12 * 3600 * 1000),
        },
        {
          status: APPLICATION_STATUS.APPROVED,
          changedBy: admin._id,
          changedByName: admin.name,
          role: admin.role,
          remarks: 'Sanctioned by Admin',
          timestamp: new Date(Date.now() - 6 * 3600 * 1000),
        },
      ],
    });

    const evalApp2 = evaluateEligibility(app2);
    evalApp2.evaluatedBy = officer._id;
    app2.eligibilityCheck = evalApp2;
    await app2.save();

    // Generate Repayment Schedule for app2
    const schedule = generateRepaymentSchedule(500000, ANNUAL_INTEREST_RATES.VEHICLE, 36, new Date());
    // Mark first EMI as PAID for demo
    if (schedule.installments && schedule.installments.length > 0) {
      schedule.installments[0].status = 'PAID';
      schedule.installments[0].paidAt = new Date();
      schedule.installments[0].remarks = 'Paid via NetBanking Auto-Debit (Ref: TXN998271)';
    }

    await RepaymentSchedule.create({
      applicationId: app2._id,
      applicant: applicant2._id,
      loanAmount: 500000,
      annualInterestRate: ANNUAL_INTEREST_RATES.VEHICLE,
      tenureMonths: 36,
      monthlyEmi: schedule.monthlyEmi,
      totalInterest: schedule.totalInterest,
      totalPayable: schedule.totalPayable,
      installments: schedule.installments,
    });

    console.log('Demo seed completed successfully:');
    console.log(' - Admin: admin@lms.local / Password@123');
    console.log(' - Loan Officer: officer@lms.local / Password@123');
    console.log(' - Applicant: applicant@lms.local / Password@123');
  } catch (error) {
    console.error('Seed data error:', error);
  }
};
