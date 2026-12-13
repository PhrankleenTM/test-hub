// shared types
export type UserRole = 'owner' | 'admin' | 'test_taker';

export type User = {
  id: string;
  fullName: string;
  email: string;
  emailVerified: boolean;
  avatarUrl: string | null;
  role: UserRole | null;
  workspaceId: string | null;
  candidateId: string | null;
};

export type Workspace = {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
  primaryColor?: string | null;
  welcomeMessage?: string | null;
  contactEmail?: string | null;
  plan?: string | null;
};

export type Membership = {
  workspace: Workspace;
  role: UserRole;
  candidateId: string | null;
};

export type AuthSession = {
  user: User;
  memberships: Membership[];
  workspace: Workspace | null;
  paymentsEnabled: boolean;
};

export type ActivityItem = {
  attemptId: string;
  status: string;
  totalScore: number;
  totalMarks: number;
  startedAt: string;
  submittedAt: string | null;
  testId: string;
  testTitle: string;
  workspaceId: string;
  workspaceName: string;
};

export type WorkspaceLookup = {
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string | null;
  welcomeMessage: string | null;
  contactEmail: string | null;
};

export type TestStatus = 'draft' | 'published' | 'closed';

export type Test = {
  id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  durationMinutes: number;
  passMarkPercent: number;
  maxAttempts: number;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  showResultImmediately: boolean;
  resultsReleased: boolean;
  availableFrom: string | null;
  availableUntil: string | null;
  status: TestStatus;
  randomQuestionCount: number | null;
  negativeMarkingEnabled: boolean;
  negativeMarkFraction: number;
  partialCreditMultiple: boolean;
  accessCode: string | null;
  priceKobo: number;
  proctoringLevel: 'off' | 'basic' | 'full';
  maxViolations: number;
  snapshotIntervalSeconds: number;
  blockPaste: boolean;
  aiMarkingEnabled: boolean;
  issueCertificate: boolean;
  certificateTitle: string | null;
  questionCount?: number;
  attemptCount?: number;
  createdAt: string;
  updatedAt: string;
};

export type QuestionType =
  | 'single_choice'
  | 'multiple_choice'
  | 'true_false'
  | 'short_answer'
  | 'theory';

export type Option = {
  id: string;
  optionText: string;
  isCorrect: boolean;
  imageUrl: string | null;
  position: number;
};

export type Question = {
  id: string;
  testId: string;
  type: QuestionType;
  questionText: string;
  marks: number;
  position: number;
  modelAnswer: string | null;
  explanation: string | null;
  imageUrl: string | null;
  acceptedAnswers: string[];
  options: Option[];
};

export type TestDetail = Test & {
  questions: Question[];
};

export type OptionInput = {
  optionText: string;
  isCorrect: boolean;
  imageUrl?: string | null;
};

export type QuestionInput = {
  type: QuestionType;
  questionText: string;
  marks: number;
  modelAnswer?: string | null;
  explanation?: string | null;
  imageUrl?: string | null;
  acceptedAnswers: string[];
  options: OptionInput[];
};

export type TestInput = {
  title: string;
  description?: string;
  instructions?: string;
  durationMinutes: number;
  passMarkPercent?: number;
  maxAttempts?: number;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  showResultImmediately?: boolean;
  randomQuestionCount?: number | null;
  negativeMarkingEnabled?: boolean;
  negativeMarkFraction?: number;
  partialCreditMultiple?: boolean;
  priceKobo?: number;
  accessCode?: string | null;
  proctoringLevel?: 'off' | 'basic' | 'full';
  maxViolations?: number;
  snapshotIntervalSeconds?: number;
  blockPaste?: boolean;
  aiMarkingEnabled?: boolean;
  issueCertificate?: boolean;
  certificateTitle?: string | null;
  availableFrom?: string | null;
  availableUntil?: string | null;
};

export type MyStatus = 'in_progress' | 'submitted' | 'graded' | null;

export type TakerTest = {
  id: string;
  title: string;
  description: string | null;
  durationMinutes: number;
  maxAttempts: number;
  availableFrom: string | null;
  availableUntil: string | null;
  status: TestStatus;
  questionCount: number;
  totalMarks: number;
  attemptsUsed: number;
  priceKobo: number;
  hasPaidAttempt: boolean;
  myStatus: MyStatus;
  inProgressAttemptId: string | null;
};

export type TakerTestInfo = {
  id: string;
  title: string;
  description: string | null;
  instructions: string | null;
  durationMinutes: number;
  passMarkPercent: number;
  questionCount: number;
  totalMarks: number;
  maxAttempts: number;
  attemptsUsed: number;
  availableFrom: string | null;
  availableUntil: string | null;
  hasAccessCode: boolean;
  priceKobo: number;
  hasPaidAttempt: boolean;
  proctoringLevel: 'off' | 'basic' | 'full';
};

export type AttemptOption = {
  id: string;
  optionText: string;
  imageUrl: string | null;
  position: number;
};

export type AttemptQuestion = {
  id: string;
  type: QuestionType;
  questionText: string;
  marks: number;
  position: number;
  imageUrl: string | null;
  options: AttemptOption[];
};

export type SavedAnswer = {
  selectedOptionIds: string[];
  textAnswer: string | null;
};

export type AttemptData = {
  attemptId: string;
  test: {
    id: string;
    title: string;
    durationMinutes: number;
    proctoringLevel: 'off' | 'basic' | 'full';
    maxViolations: number;
    snapshotIntervalSeconds: number;
    blockPaste: boolean;
  };
  questions: AttemptQuestion[];
  answers: Record<string, SavedAnswer>;
  secondsLeft: number;
};

export type StartAttemptResponse = {
  attemptId: string;
  resumed: boolean;
  secondsLeft: number;
};

export type AttemptResult = {
  released: boolean;
  status: string;
  testTitle: string;
  objectiveScore?: number;
  theoryScore?: number;
  totalScore?: number;
  totalMarks?: number;
  percentage?: number;
  passed?: boolean;
  passMarkPercent?: number;
  theoryPending?: boolean;
  certificateNumber?: string | null;
  review?: ReviewItem[];
};

export type ReviewItem = {
  questionId: string;
  type: QuestionType;
  questionText: string;
  marks: number;
  myAnswer: string[] | string | null;
  correctAnswer: string[];
  explanation: string | null;
  imageUrl: string | null;
  awardedMarks: number | null;
  feedback: string | null;
};

export type AdminAttemptRow = {
  id: string;
  status: 'in_progress' | 'submitted' | 'graded';
  fullName: string;
  email: string;
  candidateId: string | null;
  objectiveScore: number;
  theoryScore: number;
  totalScore: number;
  totalMarks: number;
  percentage: number;
  passed: boolean;
  tabSwitchCount: number;
  proctorStatus: string;
  violationCount: number;
  autoSubmitted: boolean;
  startedAt: string;
  submittedAt: string | null;
  theoryCount: number;
  theoryGraded: number;
};

export type TestAttemptsResponse = {
  test: {
    id: string;
    title: string;
    status: TestStatus;
    resultsReleased: boolean;
    passMarkPercent: number;
  };
  attempts: AdminAttemptRow[];
};

export type GradingQuestion = {
  id: string;
  answerId: string | null;
  type: QuestionType;
  questionText: string;
  marks: number;
  modelAnswer: string | null;
  explanation: string | null;
  imageUrl: string | null;
  selectedOptionIds: string[];
  textAnswer: string | null;
  awardedMarks: number | null;
  feedback: string | null;
  options: {
    id: string;
    optionText: string;
    isCorrect: boolean;
    imageUrl: string | null;
    position: number;
  }[];
};

export type GradingAttempt = {
  attempt: {
    id: string;
    testId: string;
    status: string;
    fullName: string;
    email: string;
    candidateId: string | null;
    testTitle: string;
    passMarkPercent: number;
    objectiveScore: number;
    theoryScore: number;
    totalScore: number;
    totalMarks: number;
    tabSwitchCount: number;
    startedAt: string;
    submittedAt: string | null;
  };
  questions: GradingQuestion[];
};

export type TakerRow = {
  id: string;
  fullName: string;
  email: string;
  candidateId: string | null;
  joinedAt: string;
  attemptCount: number;
};

export type BankQuestion = {
  id: string;
  type: QuestionType;
  questionText: string;
  marks: number;
  subject: string | null;
  tags: string[];
  imageUrl: string | null;
  acceptedAnswers: string[];
  modelAnswer: string | null;
  explanation: string | null;
  createdAt: string;
  options: Option[];
};

export type ImportedRow = {
  rowNumber: number;
  raw: Record<string, unknown>;
  errors: string[];
  question: {
    type: string;
    questionText: string;
    marks: number;
    options: { optionText: string; isCorrect: boolean }[];
    acceptedAnswers: string[];
    explanation: string | null;
  } | null;
};

export type ImportPreview = {
  rows: ImportedRow[];
  total: number;
  validCount: number;
};

export type TeamMember = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  joinedAt: string;
};

export type Invitation = {
  id: string;
  email: string;
  expiresAt: string;
  createdAt: string;
};

export type TeamResponse = {
  members: TeamMember[];
  invitations: Invitation[];
};

export type Plan = {
  code: string;
  name: string;
  priceMonthlyKobo: number;
  yearlyDiscountPercent: number;
  maxPublishedTests: number | null;
  maxAttemptsPerMonth: number | null;
  maxAdmins: number | null;
  allowFullProctoring: boolean;
  allowAiMarking: boolean;
  allowCertificates: boolean;
  allowPaidTests: boolean;
};

export type Subscription = {
  id: string;
  plan_code: string;
  billing_period: string;
  status: string;
  current_period_start: string;
  current_period_end: string;
};

export type BillingInfo = {
  plan: Plan;
  usage: { publishedTests: number; attemptsThisMonth: number; admins: number };
  subscription: Subscription | null;
  payout: { subaccountCode: string | null; bankName: string | null; last4: string | null };
  plans: Plan[];
};

export type Bank = {
  code: string;
  name: string;
};

export type EarningPayment = {
  id: string;
  amountKobo: number;
  platformFeeKobo: number;
  status: string;
  reference: string;
  paidAt: string | null;
  createdAt: string;
  testTitle: string | null;
  takerName: string;
  takerEmail: string;
};

export type EarningsInfo = {
  grossKobo: number;
  feesKobo: number;
  netKobo: number;
  payments: EarningPayment[];
};

export type ProctorEvent = {
  type: string;
  details: string | null;
  createdAt: string;
};

export type ProctorSnapshot = {
  id: string;
  url: string | null;
  flagged: boolean;
  reason: string | null;
  createdAt: string;
};

export type ProctoringReview = {
  attempt: {
    id: string;
    fullName: string;
    email: string;
    testTitle: string;
    baselineUrl: string | null;
    proctorStatus: string;
    proctorNote: string | null;
    violationCount: number;
    autoSubmitted: boolean;
    tabSwitchCount: number;
  };
  counts: Record<string, number>;
  events: ProctorEvent[];
  snapshots: ProctorSnapshot[];
};

export type AnalyticsOverview = {
  takers: number;
  attempts: number;
  publishedTests: number;
  averageScore: number;
  passRate: number;
  attemptsPerDay: { day: string; count: number }[];
};

export type QuestionAnalytics = {
  id: string;
  questionText: string;
  type: QuestionType;
  marks: number;
  answered: number;
  correct: number;
  skipped: number;
  percentCorrect: number;
  options: { id: string; text: string; picked: number }[];
};

export type TestAnalytics = {
  test: { id: string; title: string; passMarkPercent: number };
  summary: {
    attemptCount: number;
    average: number;
    highest: number;
    lowest: number;
    median: number;
    passRate: number;
    averageTimeSeconds: number;
    completionRate: number;
  };
  distribution: { band: string; count: number }[];
  questions: QuestionAnalytics[];
};

export type ProgressItem = {
  attemptId: string;
  testTitle: string;
  totalScore: number;
  totalMarks: number;
  percentage: number;
  status: string;
  startedAt: string;
};

export type CertificateCheck = {
  valid: boolean;
  name?: string;
  testTitle?: string;
  workspaceName?: string;
  issuedAt?: string;
  passed?: boolean;
  percentage?: number;
};
