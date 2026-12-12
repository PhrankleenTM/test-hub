import { z } from 'zod';
import { AppError } from '../middleware/errorHandler';

const emailField = z.string().trim().email('Enter a valid email');
const passwordField = z.string().min(8, 'Password must be at least 8 characters');
const dateField = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Enter a valid date');
const optionalDate = dateField.nullable().optional();
const imageUrlField = z.string().trim().url('Enter a valid image url').nullable().optional();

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
  randomQuestionCount: z.coerce.number().int().positive().nullable().optional(),
  negativeMarkingEnabled: z.boolean().default(false),
  negativeMarkFraction: z.coerce.number().min(0).max(1).default(0),
  partialCreditMultiple: z.boolean().default(false),
  priceKobo: z.coerce.number().int().min(0, 'Price cannot be negative').default(0),
  accessCode: z.string().trim().max(50).nullable().optional(),
  proctoringLevel: z.enum(['off', 'basic', 'full']).default('off'),
  maxViolations: z.coerce.number().int().min(0).default(5),
  snapshotIntervalSeconds: z.coerce.number().int().min(10).default(30),
  blockPaste: z.boolean().default(false),
  aiMarkingEnabled: z.boolean().default(false),
  issueCertificate: z.boolean().default(false),
  certificateTitle: z.string().trim().max(120).nullable().optional(),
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
  randomQuestionCount: z.coerce.number().int().positive().nullable().optional(),
  negativeMarkingEnabled: z.boolean().optional(),
  negativeMarkFraction: z.coerce.number().min(0).max(1).optional(),
  partialCreditMultiple: z.boolean().optional(),
  priceKobo: z.coerce.number().int().min(0).optional(),
  accessCode: z.string().trim().max(50).nullable().optional(),
  proctoringLevel: z.enum(['off', 'basic', 'full']).optional(),
  maxViolations: z.coerce.number().int().min(0).optional(),
  snapshotIntervalSeconds: z.coerce.number().int().min(10).optional(),
  blockPaste: z.boolean().optional(),
  aiMarkingEnabled: z.boolean().optional(),
  issueCertificate: z.boolean().optional(),
  certificateTitle: z.string().trim().max(120).nullable().optional(),
  availableFrom: optionalDate,
  availableUntil: optionalDate,
});

export const optionInputSchema = z.object({
  optionText: z.string().trim().min(1, 'Option text is required'),
  isCorrect: z.boolean().default(false),
  imageUrl: imageUrlField,
});

export const questionInputSchema = z.object({
  type: z.enum(['single_choice', 'multiple_choice', 'true_false', 'short_answer', 'theory']),
  questionText: z.string().trim().min(1, 'Question text is required'),
  marks: z.coerce.number().positive('Marks must be more than 0').default(1),
  modelAnswer: z.string().trim().nullable().optional(),
  explanation: z.string().trim().nullable().optional(),
  imageUrl: imageUrlField,
  acceptedAnswers: z.array(z.string().trim().min(1)).default([]),
  options: z.array(optionInputSchema).default([]),
});

export const bankQuestionSchema = questionInputSchema.extend({
  subject: z.string().trim().nullable().optional(),
  tags: z.array(z.string().trim().min(1)).default([]),
});

export const fromBankSchema = z.object({
  questionIds: z.array(z.string().uuid()).min(1, 'Choose at least one question'),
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

export const importConfirmSchema = z.object({
  target: z.enum(['test', 'bank']),
  testId: z.string().uuid().optional(),
  rows: z.array(z.record(z.string(), z.unknown())).min(1).max(500),
});

export const startAttemptSchema = z.object({
  accessCode: z.string().trim().optional(),
});

export const inviteSchema = z.object({
  email: emailField,
});

export const acceptInviteSchema = z.object({
  token: z.string().min(1, 'Invite token is missing'),
  fullName: z.string().trim().min(2, 'Please enter your full name'),
  password: passwordField,
});

export const brandingSchema = z.object({
  logoUrl: imageUrlField,
  primaryColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Use a colour like #1d4ed8')
    .optional(),
  welcomeMessage: z.string().trim().nullable().optional(),
  contactEmail: z.string().trim().email('Enter a valid email').nullable().optional(),
});

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2, 'Workspace name is required'),
});

export const switchWorkspaceSchema = z.object({
  workspaceId: z.string().uuid('Invalid workspace'),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name').optional(),
  avatarUrl: z.string().trim().url('Enter a valid image url').nullable().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Enter your current password'),
  newPassword: passwordField,
});

export const billingCheckoutSchema = z.object({
  planCode: z.string().trim().min(1, 'Choose a plan'),
  period: z.enum(['monthly', 'yearly']).default('monthly'),
});

export const payoutAccountSchema = z.object({
  bankCode: z.string().trim().min(1, 'Choose a bank'),
  bankName: z.string().trim().min(1, 'Choose a bank'),
  accountNumber: z.string().trim().regex(/^\d{10}$/, 'Enter a 10 digit account number'),
  accountName: z.string().trim().min(2, 'Enter the account name'),
});

export const proctorEventSchema = z.object({
  type: z.enum([
    'tab_switch',
    'fullscreen_exit',
    'copy_paste',
    'no_face',
    'multiple_faces',
    'camera_off',
  ]),
  details: z.string().trim().max(500).optional(),
});

export const snapshotSchema = z.object({
  publicId: z.string().trim().min(1),
  format: z.string().trim().min(1).max(10),
  flagged: z.boolean().default(false),
  reason: z.string().trim().max(200).optional(),
});

export const baselineSchema = z.object({
  publicId: z.string().trim().min(1),
  format: z.string().trim().min(1).max(10),
});

export const proctorStatusSchema = z.object({
  status: z.enum(['cleared', 'flagged']),
  note: z.string().trim().max(1000).optional(),
});

export const idSchema = z.string().uuid('Invalid id');

// checks question rules
export function checkQuestion(input: {
  type: string;
  options: { isCorrect: boolean }[];
  acceptedAnswers: string[];
}) {
  if (input.type === 'theory') {
    return;
  }

  if (input.type === 'short_answer') {
    if (input.acceptedAnswers.length === 0) {
      throw new AppError(400, 'Add at least 1 accepted answer');
    }
    return;
  }

  if (input.options.length < 2) {
    throw new AppError(400, 'Add at least 2 options');
  }

  const correctCount = input.options.filter((option) => option.isCorrect).length;

  if (input.type === 'multiple_choice') {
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
