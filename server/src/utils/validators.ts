import { z } from 'zod';
import { AppError } from '../middleware/errorHandler';

const emailField = z.string().trim().email('Enter a valid email');
const passwordField = z.string().min(8, 'Password must be at least 8 characters');
const dateField = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Enter a valid date');
const optionalDate = dateField.nullable().optional();

export const adminSignupSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name'),
  email: emailField,
  password: passwordField,
  workspaceName: z.string().trim().min(2, 'Workspace name is required'),
});

export const takerSignupSchema = z.object({
  workspaceSlug: z.string().trim().min(1, 'Workspace is required'),
  fullName: z.string().trim().min(2, 'Please enter your full name'),
  email: emailField,
  password: passwordField,
  candidateId: z.string().trim().optional(),
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Password is required'),
  workspaceSlug: z.string().trim().optional(),
});

export const testCreateSchema = z.object({
  title: z.string().trim().min(1, 'Title is required'),
  description: z.string().trim().optional(),
  instructions: z.string().trim().optional(),
  durationMinutes: z.coerce
    .number()
    .int('Duration must be a whole number')
    .min(1, 'Duration must be at least 1 minute')
    .max(600, 'Duration cannot exceed 600 minutes'),
  passMarkPercent: z.coerce.number().int().min(0).max(100).default(50),
  maxAttempts: z.coerce.number().int().min(1).default(1),
  shuffleQuestions: z.boolean().default(false),
  shuffleOptions: z.boolean().default(false),
  showResultImmediately: z.boolean().default(false),
  availableFrom: optionalDate,
  availableUntil: optionalDate,
});

export const testUpdateSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').optional(),
  description: z.string().trim().nullable().optional(),
  instructions: z.string().trim().nullable().optional(),
  durationMinutes: z.coerce.number().int().min(1).max(600).optional(),
  passMarkPercent: z.coerce.number().int().min(0).max(100).optional(),
  maxAttempts: z.coerce.number().int().min(1).optional(),
  shuffleQuestions: z.boolean().optional(),
  shuffleOptions: z.boolean().optional(),
  showResultImmediately: z.boolean().optional(),
  availableFrom: optionalDate,
  availableUntil: optionalDate,
});

export const optionInputSchema = z.object({
  optionText: z.string().trim().min(1, 'Option text is required'),
  isCorrect: z.boolean().default(false),
});

export const questionInputSchema = z.object({
  type: z.enum(['single_choice', 'multiple_choice', 'true_false', 'theory']),
  questionText: z.string().trim().min(1, 'Question text is required'),
  marks: z.coerce.number().positive('Marks must be more than 0').default(1),
  modelAnswer: z.string().trim().nullable().optional(),
  explanation: z.string().trim().nullable().optional(),
  options: z.array(optionInputSchema).default([]),
});

export const moveQuestionSchema = z.object({
  direction: z.enum(['up', 'down']),
});

export const answerInputSchema = z.object({
  selectedOptionIds: z.array(z.string().uuid('Invalid option')).optional(),
  textAnswer: z.string().nullable().optional(),
});

export const attemptEventSchema = z.object({
  type: z.literal('tab_switch'),
});

export const gradeAttemptSchema = z.object({
  grades: z
    .array(
      z.object({
        questionId: z.string().uuid('Invalid question'),
        awardedMarks: z.coerce.number().min(0, 'Marks cannot be negative'),
        feedback: z.string().trim().nullable().optional(),
      })
    )
    .min(1, 'Add at least one grade'),
});

export const verifyEmailSchema = z
  .object({
    token: z.string().trim().optional(),
    code: z.string().trim().regex(/^\d{6}$/, 'Enter the 6 digit code').optional(),
  })
  .refine((data) => data.token || data.code, 'Enter the code from your email');

export const forgotPasswordSchema = z.object({
  email: emailField,
  workspaceSlug: z.string().trim().optional(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is missing'),
  password: passwordField,
});

export const idSchema = z.string().uuid('Invalid id');

// checks objective question rules
export function checkQuestionOptions(type: string, options: { isCorrect: boolean }[]) {
  if (type === 'theory') {
    return;
  }

  if (options.length < 2) {
    throw new AppError(400, 'Add at least 2 options');
  }

  const correctCount = options.filter((option) => option.isCorrect).length;

  if (type === 'multiple_choice') {
    if (correctCount < 1) {
      throw new AppError(400, 'Mark at least 1 correct option');
    }
    return;
  }

  if (correctCount !== 1) {
    throw new AppError(400, 'Mark exactly 1 correct option');
  }
}

// validates input, throws 400
export function validate<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new AppError(400, result.error.issues[0]?.message || 'Invalid input');
  }
  return result.data;
}
