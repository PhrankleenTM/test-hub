// shared types
export type UserRole = 'owner' | 'admin' | 'test_taker';

export type User = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  candidateId: string | null;
  workspaceId: string;
};

export type Workspace = {
  id: string;
  name: string;
  slug: string;
};

export type WorkspaceLookup = {
  name: string;
  slug: string;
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
  questionCount?: number;
  attemptCount?: number;
  createdAt: string;
  updatedAt: string;
};

export type QuestionType = 'single_choice' | 'multiple_choice' | 'true_false' | 'theory';

export type Option = {
  id: string;
  optionText: string;
  isCorrect: boolean;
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
  options: Option[];
};

export type TestDetail = Test & {
  questions: Question[];
};

export type OptionInput = {
  optionText: string;
  isCorrect: boolean;
};

export type QuestionInput = {
  type: QuestionType;
  questionText: string;
  marks: number;
  modelAnswer?: string | null;
  explanation?: string | null;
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
  availableFrom?: string | null;
  availableUntil?: string | null;
};
