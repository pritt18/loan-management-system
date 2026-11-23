import { LoanApplication } from '../models/LoanApplication.js';
import { RepaymentSchedule } from '../models/RepaymentSchedule.js';
import { AuditLog } from '../models/AuditLog.js';
import { APPLICATION_STATUS, ANNUAL_INTEREST_RATES, USER_ROLES } from '../config/constants.js';
import { calculateEmi, generateRepaymentSchedule } from '../services/emiService.js';
import { evaluateEligibility } from '../services/eligibilityService.js';
import { sendNotification } from '../services/notificationService.js';
import { generateLoanSummaryCsv } from '../services/exportService.js';

export const saveOrUpdateDraft = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { personalDetails, loanDetails, incomeDetails, currentStep } = req.body;

    let application;
    if (id) {
      application = await LoanApplication.findOne({ _id: id, applicant: req.user._id });
      if (!application) {
        return res.status(404).json({ success: false, message: 'Draft application not found' });
      }
      if (application.status !== APPLICATION_STATUS.DRAFT && application.status !== APPLICATION_STATUS.MORE_INFO_NEEDED) {
        return res.status(400).json({ success: false, message: 'Only draft applications can be edited' });
      }
    } else {
      application = new LoanApplication({
        applicant: req.user._id,
        status: APPLICATION_STATUS.DRAFT,
        timeline: [
          {
            status: APPLICATION_STATUS.DRAFT,
            changedBy: req.user._id,
            changedByName: req.user.name,
            role: req.user.role,
            remarks: 'Application draft created',
          },
        ],
      });
    }

    if (personalDetails) {
      application.personalDetails = { ...application.personalDetails.toObject(), ...personalDetails };
    }

    if (loanDetails) {
      const type = loanDetails.loanType || application.loanDetails?.loanType || 'PERSONAL';
      const interestRate = ANNUAL_INTEREST_RATES[type] || 12.0;
      const amount = loanDetails.amount !== undefined ? Number(loanDetails.amount) : application.loanDetails?.amount || 0;
      const tenure = loanDetails.tenureMonths !== undefined ? Number(loanDetails.tenureMonths) : application.loanDetails?.tenureMonths || 12;
      const { monthlyEmi } = calculateEmi(amount, interestRate, tenure);

      application.loanDetails = {
        ...application.loanDetails.toObject(),
        ...loanDetails,
        interestRate,
        estimatedEmi: monthlyEmi,
      };
    }

    if (incomeDetails) {
      application.incomeDetails = { ...application.incomeDetails.toObject(), ...incomeDetails };
    }

    if (currentStep) {
      application.currentStep = currentStep;
    }

    await application.save();

    res.status(200).json({
      success: true,
      message: 'Draft saved successfully',
      data: { application },
    });
  } catch (error) {
    next(error);
  }
};

export const submitApplication = async (req, res, next) => {
  try {
    const { id } = req.params;
    const application = await LoanApplication.findOne({ _id: id, applicant: req.user._id });

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    if (application.status !== APPLICATION_STATUS.DRAFT) {
      return res.status(400).json({
        success: false,
        message: `Cannot submit application in '${application.status}' state`,
      });
    }

    // Validate completeness
    const { personalDetails, loanDetails, incomeDetails, documents } = application;
    if (!personalDetails?.fullName || !personalDetails?.panNumber || !personalDetails?.dateOfBirth) {
      return res.status(400).json({
        success: false,
        message: 'Personal details are incomplete. Please complete step 1.',
      });
    }
    if (!loanDetails?.amount || loanDetails.amount < 10000 || !loanDetails?.tenureMonths) {
      return res.status(400).json({
        success: false,
        message: 'Loan details are incomplete. Please specify amount (min ₹10,000) and tenure.',
      });
    }
    if (!incomeDetails?.monthlyIncome || incomeDetails.monthlyIncome < 1000) {
      return res.status(400).json({
        success: false,
        message: 'Income details are incomplete. Please complete step 3.',
      });
    }

    const previousStatus = application.status;
    application.status = APPLICATION_STATUS.SUBMITTED;
    application.currentStep = 5;

    const timelineItem = {
      status: APPLICATION_STATUS.SUBMITTED,
      changedBy: req.user._id,
      changedByName: req.user.name,
      role: req.user.role,
      remarks: 'Application submitted for officer review',
    };
    application.timeline.push(timelineItem);

    await application.save();

    // Create Audit Log
    await AuditLog.create({
      applicationId: application._id,
      performedBy: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'SUBMIT_APPLICATION',
      previousStatus,
      newStatus: APPLICATION_STATUS.SUBMITTED,
      remarks: 'Applicant submitted completed application',
    });

    // Simulated Notification
    await sendNotification({
      recipientId: req.user._id,
      applicationId: application._id,
      title: 'Loan Application Submitted',
      message: `Your loan application ${application.applicationNumber} for ₹${application.loanDetails.amount.toLocaleString(
        'en-IN'
      )} has been successfully submitted and is under queue for initial review.`,
    });

    res.status(200).json({
      success: true,
      message: 'Application submitted successfully',
      data: { application },
    });
  } catch (error) {
    next(error);
  }
};

export const uploadDocument = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { documentType } = req.body;

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select a document file to upload' });
    }

    const application = await LoanApplication.findOne({ _id: id, applicant: req.user._id });
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    const newDoc = {
      documentType: documentType || 'ADDITIONAL_DOC',
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: `/uploads/${req.file.filename}`,
      mimeType: req.file.mimetype,
      size: req.file.size,
      uploadedAt: new Date(),
    };

    application.documents.push(newDoc);
    await application.save();

    res.status(201).json({
      success: true,
      message: 'Document uploaded successfully',
      data: { document: newDoc },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteDocument = async (req, res, next) => {
  try {
    const { id, docId } = req.params;
    const application = await LoanApplication.findOne({ _id: id, applicant: req.user._id });

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    if (application.status !== APPLICATION_STATUS.DRAFT && application.status !== APPLICATION_STATUS.MORE_INFO_NEEDED) {
      return res.status(400).json({ success: false, message: 'Cannot modify documents on submitted application' });
    }

    application.documents = application.documents.filter((doc) => doc._id.toString() !== docId);
    await application.save();

    res.status(200).json({
      success: true,
      message: 'Document removed successfully',
      data: { documents: application.documents },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyApplications = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const query = { applicant: req.user._id };
    if (req.query.status) {
      query.status = req.query.status;
    }

    const [applications, total] = await Promise.all([
      LoanApplication.find(query).sort({ updatedAt: -1 }).skip(skip).limit(limit),
      LoanApplication.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: {
        applications,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllApplications = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const query = {};

    // Filter by status
    if (req.query.status) {
      query.status = req.query.status;
    }

    // Filter by loan type
    if (req.query.loanType) {
      query['loanDetails.loanType'] = req.query.loanType;
    }

    // Search by applicant name, PAN, or application number
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, 'i');
      query.$or = [
        { applicationNumber: searchRegex },
        { 'personalDetails.fullName': searchRegex },
        { 'personalDetails.panNumber': searchRegex },
      ];
    }

    // Date range filter
    if (req.query.startDate || req.query.endDate) {
      query.createdAt = {};
      if (req.query.startDate) query.createdAt.$gte = new Date(req.query.startDate);
      if (req.query.endDate) query.createdAt.$lte = new Date(req.query.endDate);
    }

    const [applications, total] = await Promise.all([
      LoanApplication.find(query)
        .populate('applicant', 'name email phone')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      LoanApplication.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: {
        applications,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getApplicationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const application = await LoanApplication.findById(id).populate('applicant', 'name email phone');

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    // Authorization check: Applicant can only view their own
    if (req.user.role === USER_ROLES.APPLICANT && application.applicant._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You are not authorized to view this application' });
    }

    // If approved, fetch repayment schedule
    let repaymentSchedule = null;
    if (application.status === APPLICATION_STATUS.APPROVED) {
      repaymentSchedule = await RepaymentSchedule.findOne({ applicationId: application._id });
    }

    // Fetch audit logs
    const auditLogs = await AuditLog.find({ applicationId: application._id }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: {
        application,
        repaymentSchedule,
        auditLogs,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const runEligibilityCheck = async (req, res, next) => {
  try {
    const { id } = req.params;
    const application = await LoanApplication.findById(id);

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    const evaluation = evaluateEligibility(application);
    evaluation.evaluatedBy = req.user._id;

    application.eligibilityCheck = evaluation;
    await application.save();

    res.status(200).json({
      success: true,
      message: 'Eligibility evaluation completed',
      data: {
        eligibilityCheck: evaluation,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const officerReview = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { recommendation, notes } = req.body;

    const application = await LoanApplication.findById(id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    const previousStatus = application.status;
    let newStatus;

    if (recommendation === 'RECOMMENDED_APPROVAL') {
      newStatus = APPLICATION_STATUS.RECOMMENDED_APPROVAL;
    } else if (recommendation === 'RECOMMENDED_REJECTION') {
      newStatus = APPLICATION_STATUS.RECOMMENDED_REJECTION;
    } else if (recommendation === 'MORE_INFO_NEEDED') {
      newStatus = APPLICATION_STATUS.MORE_INFO_NEEDED;
      application.moreInfoRequests.push({
        requestedBy: req.user._id,
        requestedByName: req.user.name,
        requestNote: notes,
        requestedAt: new Date(),
      });
    } else {
      return res.status(400).json({ success: false, message: 'Invalid recommendation type' });
    }

    application.status = newStatus;
    application.officerReview = {
      reviewedBy: req.user._id,
      reviewedByName: req.user.name,
      recommendation,
      notes,
      reviewedAt: new Date(),
    };

    application.timeline.push({
      status: newStatus,
      changedBy: req.user._id,
      changedByName: req.user.name,
      role: req.user.role,
      remarks: `Officer review: ${recommendation}. Notes: ${notes}`,
    });

    await application.save();

    await AuditLog.create({
      applicationId: application._id,
      performedBy: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: `OFFICER_${recommendation}`,
      previousStatus,
      newStatus,
      remarks: notes,
    });

    // Notify applicant
    const notificationTitle =
      recommendation === 'MORE_INFO_NEEDED'
        ? 'Action Required: Additional Information Requested'
        : `Loan Application Update: ${recommendation.replace('_', ' ')}`;

    await sendNotification({
      recipientId: application.applicant,
      applicationId: application._id,
      title: notificationTitle,
      message:
        recommendation === 'MORE_INFO_NEEDED'
          ? `Loan Officer ${req.user.name} has requested more information: "${notes}". Please log in to review and respond.`
          : `Loan Officer ${req.user.name} has reviewed your application and recommended: ${recommendation.replace('_', ' ')}. Final approval is pending Admin decision.`,
    });

    res.status(200).json({
      success: true,
      message: 'Officer review submitted successfully',
      data: { application },
    });
  } catch (error) {
    next(error);
  }
};

export const adminDecision = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { decision, remarks } = req.body;

    const application = await LoanApplication.findById(id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    const previousStatus = application.status;
    const newStatus = decision === 'APPROVED' ? APPLICATION_STATUS.APPROVED : APPLICATION_STATUS.REJECTED;

    application.status = newStatus;
    application.adminReview = {
      reviewedBy: req.user._id,
      reviewedByName: req.user.name,
      decision,
      remarks,
      reviewedAt: new Date(),
    };

    application.timeline.push({
      status: newStatus,
      changedBy: req.user._id,
      changedByName: req.user.name,
      role: req.user.role,
      remarks: `Admin decision: ${decision}. Remarks: ${remarks}`,
    });

    await application.save();

    await AuditLog.create({
      applicationId: application._id,
      performedBy: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: `ADMIN_${decision}`,
      previousStatus,
      newStatus,
      remarks,
    });

    // If Approved, generate repayment schedule automatically!
    let repaymentSchedule = null;
    if (decision === 'APPROVED') {
      const { amount, interestRate, tenureMonths } = application.loanDetails;
      const scheduleData = generateRepaymentSchedule(amount, interestRate, tenureMonths, new Date());

      // Upsert repayment schedule
      repaymentSchedule = await RepaymentSchedule.findOneAndUpdate(
        { applicationId: application._id },
        {
          applicationId: application._id,
          applicant: application.applicant,
          loanAmount: amount,
          annualInterestRate: interestRate,
          tenureMonths,
          monthlyEmi: scheduleData.monthlyEmi,
          totalInterest: scheduleData.totalInterest,
          totalPayable: scheduleData.totalPayable,
          installments: scheduleData.installments,
        },
        { upsert: true, new: true }
      );
    }

    // Send Notification to Applicant
    await sendNotification({
      recipientId: application.applicant,
      applicationId: application._id,
      title: `Loan Application ${decision === 'APPROVED' ? 'Approved!' : 'Status Update'}`,
      message:
        decision === 'APPROVED'
          ? `Congratulations! Your loan application ${application.applicationNumber} for ₹${application.loanDetails.amount.toLocaleString(
              'en-IN'
            )} has been approved. Your EMI repayment schedule has been generated.`
          : `Your loan application ${application.applicationNumber} has been rejected. Reason: ${remarks}`,
    });

    res.status(200).json({
      success: true,
      message: `Application marked as ${decision}`,
      data: {
        application,
        repaymentSchedule,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const respondMoreInfo = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { response } = req.body;

    const application = await LoanApplication.findOne({ _id: id, applicant: req.user._id });
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    if (application.status !== APPLICATION_STATUS.MORE_INFO_NEEDED) {
      return res.status(400).json({
        success: false,
        message: 'No pending more information request found on this application',
      });
    }

    // Update the last moreInfoRequest
    const lastRequest = application.moreInfoRequests[application.moreInfoRequests.length - 1];
    if (lastRequest) {
      lastRequest.applicantResponse = response;
      lastRequest.responseDate = new Date();
    }

    const previousStatus = application.status;
    application.status = APPLICATION_STATUS.UNDER_REVIEW;

    application.timeline.push({
      status: APPLICATION_STATUS.UNDER_REVIEW,
      changedBy: req.user._id,
      changedByName: req.user.name,
      role: req.user.role,
      remarks: `Applicant responded: "${response}". Returned to review queue.`,
    });

    await application.save();

    await AuditLog.create({
      applicationId: application._id,
      performedBy: req.user._id,
      userName: req.user.name,
      userRole: req.user.role,
      action: 'RESPOND_MORE_INFO',
      previousStatus,
      newStatus: APPLICATION_STATUS.UNDER_REVIEW,
      remarks: response,
    });

    res.status(200).json({
      success: true,
      message: 'Response submitted successfully. Application returned to review queue.',
      data: { application },
    });
  } catch (error) {
    next(error);
  }
};

export const updateEmiStatus = async (req, res, next) => {
  try {
    const { id, installmentNumber } = req.params;
    const { status, remarks } = req.body;

    const schedule = await RepaymentSchedule.findOne({ applicationId: id });
    if (!schedule) {
      return res.status(404).json({ success: false, message: 'Repayment schedule not found' });
    }

    const installment = schedule.installments.find(
      (inst) => inst.installmentNumber === parseInt(installmentNumber)
    );

    if (!installment) {
      return res.status(404).json({ success: false, message: 'Installment number not found' });
    }

    installment.status = status;
    if (status === 'PAID') {
      installment.paidAt = new Date();
    } else {
      installment.paidAt = null;
    }
    if (remarks) {
      installment.remarks = remarks;
    }

    await schedule.save();

    res.status(200).json({
      success: true,
      message: `Installment #${installmentNumber} marked as ${status}`,
      data: { installment, schedule },
    });
  } catch (error) {
    next(error);
  }
};

export const exportLoanCsv = async (req, res, next) => {
  try {
    const { id } = req.params;
    const application = await LoanApplication.findById(id).populate('applicant', 'name email phone');

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    if (req.user.role === USER_ROLES.APPLICANT && application.applicant._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    const repaymentSchedule = await RepaymentSchedule.findOne({ applicationId: application._id });
    const csvContent = generateLoanSummaryCsv(application, repaymentSchedule);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${application.applicationNumber}-summary.csv"`);
    res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};
