import { z } from 'zod';
import { USER_ROLES } from '../config/constants.js';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Please provide a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum([USER_ROLES.APPLICANT, USER_ROLES.LOAN_OFFICER, USER_ROLES.ADMIN]).optional().default(USER_ROLES.APPLICANT),
  phone: z.string().optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export const updateRoleSchema = z.object({
  role: z.enum([USER_ROLES.APPLICANT, USER_ROLES.LOAN_OFFICER, USER_ROLES.ADMIN]),
});
