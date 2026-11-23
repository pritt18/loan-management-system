import express from 'express';
import { getUsers, getUserById, updateUserRole, toggleUserStatus } from '../controllers/userController.js';
import { authenticateToken, requireRole } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validationMiddleware.js';
import { updateRoleSchema } from '../validators/authValidator.js';
import { USER_ROLES } from '../config/constants.js';

const router = express.Router();

// All user management routes require ADMIN role
router.use(authenticateToken, requireRole(USER_ROLES.ADMIN));

router.get('/', getUsers);
router.get('/:id', getUserById);
router.patch('/:id/role', validateBody(updateRoleSchema), updateUserRole);
router.patch('/:id/status', toggleUserStatus);

export default router;
