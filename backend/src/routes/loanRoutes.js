import express from 'express';
import {
  saveOrUpdateDraft,
  submitApplication,
  uploadDocument,
  deleteDocument,
  getMyApplications,
  getAllApplications,
  getApplicationById,
  runEligibilityCheck,
  officerReview,
  adminDecision,
  respondMoreInfo,
  updateEmiStatus,
  exportLoanCsv,
} from '../controllers/loanController.js';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/uploadMiddleware.js';
import { validateBody } from '../middleware/validationMiddleware.js';
import {
  saveDraftSchema,
  officerReviewSchema,
  adminDecisionSchema,
  moreInfoResponseSchema,
  updateEmiStatusSchema,
} from '../validators/loanValidator.js';
import { USER_ROLES } from '../config/constants.js';

const router = express.Router();

router.use(authenticateToken);

// Applicant endpoints
router.post('/draft', requireRole(USER_ROLES.APPLICANT), validateBody(saveDraftSchema), saveOrUpdateDraft);
router.put('/draft/:id', requireRole(USER_ROLES.APPLICANT), validateBody(saveDraftSchema), saveOrUpdateDraft);
router.post('/submit/:id', requireRole(USER_ROLES.APPLICANT), submitApplication);
router.post('/:id/documents', requireRole(USER_ROLES.APPLICANT), upload.single('file'), uploadDocument);
router.delete('/:id/documents/:docId', requireRole(USER_ROLES.APPLICANT), deleteDocument);
router.get('/my', requireRole(USER_ROLES.APPLICANT), getMyApplications);
router.post('/:id/respond-more-info', requireRole(USER_ROLES.APPLICANT), validateBody(moreInfoResponseSchema), respondMoreInfo);

// Shared/Role-aware endpoints
router.get('/all', requireRole(USER_ROLES.LOAN_OFFICER, USER_ROLES.ADMIN), getAllApplications);
router.get('/:id', getApplicationById);
router.get('/:id/export', exportLoanCsv);

// Loan Officer endpoints
router.post('/:id/eligibility-check', requireRole(USER_ROLES.LOAN_OFFICER, USER_ROLES.ADMIN), runEligibilityCheck);
router.post('/:id/officer-review', requireRole(USER_ROLES.LOAN_OFFICER), validateBody(officerReviewSchema), officerReview);

// Admin endpoints
router.post('/:id/admin-decision', requireRole(USER_ROLES.ADMIN), validateBody(adminDecisionSchema), adminDecision);
router.patch(
  '/:id/installments/:installmentNumber',
  requireRole(USER_ROLES.ADMIN),
  validateBody(updateEmiStatusSchema),
  updateEmiStatus
);

export default router;
