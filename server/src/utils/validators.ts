import { z } from 'zod';
import { AppError } from '../middleware/errorHandler';

export const adminSignupSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name'),
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  workspaceName: z.string().trim().min(2, 'Workspace name is required'),
});

export const takerSignupSchema = z.object({
  workspaceSlug: z.string().trim().min(1, 'Workspace is required'),
  fullName: z.string().trim().min(2, 'Please enter your full name'),
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  candidateId: z.string().trim().optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
  workspaceSlug: z.string().trim().optional(),
});

// validates input, throws 400
export function validate<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new AppError(400, result.error.issues[0]?.message || 'Invalid input');
  }
  return result.data;
}
