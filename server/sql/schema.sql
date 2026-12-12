-- TestHub full database schema
-- Run once in a new Neon database.

-- Needed for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- A workspace belongs to one test setter
CREATE TABLE workspaces (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  plan        TEXT NOT NULL DEFAULT 'free',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Both admins and test takers live here, separated by the role column
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  role          TEXT NOT NULL CHECK (role IN ('admin', 'test_taker')),
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  candidate_id  TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (workspace_id, email)
);

CREATE TABLE tests (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id        UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  created_by          UUID NOT NULL REFERENCES users(id),
  title               TEXT NOT NULL,
  description         TEXT,
  instructions        TEXT,
  duration_minutes    INTEGER NOT NULL CHECK (duration_minutes BETWEEN 1 AND 600),
  pass_mark_percent   INTEGER NOT NULL DEFAULT 50 CHECK (pass_mark_percent BETWEEN 0 AND 100),
  max_attempts        INTEGER NOT NULL DEFAULT 1 CHECK (max_attempts >= 1),
  shuffle_questions   BOOLEAN NOT NULL DEFAULT false,
  shuffle_options     BOOLEAN NOT NULL DEFAULT false,
  show_result_immediately BOOLEAN NOT NULL DEFAULT false,
  results_released    BOOLEAN NOT NULL DEFAULT false,
  available_from      TIMESTAMPTZ,
  available_until     TIMESTAMPTZ,
  status              TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed')),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE questions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id       UUID NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
  type          TEXT NOT NULL CHECK (type IN ('single_choice', 'multiple_choice', 'true_false', 'theory')),
  question_text TEXT NOT NULL,
  marks         NUMERIC(6,2) NOT NULL DEFAULT 1 CHECK (marks > 0),
  position      INTEGER NOT NULL,
  model_answer  TEXT,
  explanation   TEXT
);

-- Options for objective questions
CREATE TABLE options (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  option_text TEXT NOT NULL,
  is_correct  BOOLEAN NOT NULL DEFAULT false,
  position    INTEGER NOT NULL
);

CREATE TABLE attempts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id         UUID NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status          TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'graded')),
  started_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at      TIMESTAMPTZ NOT NULL,
  submitted_at    TIMESTAMPTZ,
  question_order  JSONB NOT NULL,
  objective_score NUMERIC(8,2) NOT NULL DEFAULT 0,
  theory_score    NUMERIC(8,2) NOT NULL DEFAULT 0,
  total_score     NUMERIC(8,2) NOT NULL DEFAULT 0,
  total_marks     NUMERIC(8,2) NOT NULL DEFAULT 0,
  tab_switch_count INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE answers (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id          UUID NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  question_id         UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected_option_ids UUID[] NOT NULL DEFAULT '{}',
  text_answer         TEXT,
  awarded_marks       NUMERIC(6,2),
  grader_feedback     TEXT,
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, question_id)
);

-- Helpful indexes
CREATE INDEX idx_users_workspace ON users(workspace_id);
CREATE INDEX idx_tests_workspace ON tests(workspace_id);
CREATE INDEX idx_questions_test ON questions(test_id, position);
CREATE INDEX idx_options_question ON options(question_id);
CREATE INDEX idx_attempts_test ON attempts(test_id);
CREATE INDEX idx_attempts_user ON attempts(user_id);
CREATE INDEX idx_answers_attempt ON answers(attempt_id);

-- ---------------------------------------------------------------------------
-- Extended scope additions
-- ---------------------------------------------------------------------------

-- Roles now include owner
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('owner', 'admin', 'test_taker'));
ALTER TABLE users ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN password_changed_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Workspace branding and payouts
ALTER TABLE workspaces ADD COLUMN logo_url TEXT;
ALTER TABLE workspaces ADD COLUMN primary_color TEXT NOT NULL DEFAULT '#1d4ed8';
ALTER TABLE workspaces ADD COLUMN welcome_message TEXT;
ALTER TABLE workspaces ADD COLUMN contact_email TEXT;
ALTER TABLE workspaces ADD COLUMN paystack_subaccount_code TEXT;
ALTER TABLE workspaces ADD COLUMN payout_bank_name TEXT;
ALTER TABLE workspaces ADD COLUMN payout_account_last4 TEXT;

-- Test settings
ALTER TABLE tests ADD COLUMN price_kobo INTEGER NOT NULL DEFAULT 0 CHECK (price_kobo >= 0);
ALTER TABLE tests ADD COLUMN access_code TEXT;
ALTER TABLE tests ADD COLUMN proctoring_level TEXT NOT NULL DEFAULT 'off' CHECK (proctoring_level IN ('off', 'basic', 'full'));
ALTER TABLE tests ADD COLUMN max_violations INTEGER NOT NULL DEFAULT 5 CHECK (max_violations >= 0);
ALTER TABLE tests ADD COLUMN snapshot_interval_seconds INTEGER NOT NULL DEFAULT 30 CHECK (snapshot_interval_seconds >= 10);
ALTER TABLE tests ADD COLUMN block_paste BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE tests ADD COLUMN random_question_count INTEGER CHECK (random_question_count IS NULL OR random_question_count > 0);
ALTER TABLE tests ADD COLUMN negative_marking_enabled BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE tests ADD COLUMN negative_mark_fraction NUMERIC(4,2) NOT NULL DEFAULT 0 CHECK (negative_mark_fraction BETWEEN 0 AND 1);
ALTER TABLE tests ADD COLUMN partial_credit_multiple BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE tests ADD COLUMN issue_certificate BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE tests ADD COLUMN certificate_title TEXT;
ALTER TABLE tests ADD COLUMN ai_marking_enabled BOOLEAN NOT NULL DEFAULT false;

-- Question changes
ALTER TABLE questions DROP CONSTRAINT IF EXISTS questions_type_check;
ALTER TABLE questions ADD CONSTRAINT questions_type_check
  CHECK (type IN ('single_choice', 'multiple_choice', 'true_false', 'short_answer', 'theory'));
ALTER TABLE questions ADD COLUMN image_url TEXT;
ALTER TABLE questions ADD COLUMN accepted_answers TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE options ADD COLUMN image_url TEXT;

-- Attempt changes
ALTER TABLE attempts ADD COLUMN violation_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE attempts ADD COLUMN auto_submitted BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE attempts ADD COLUMN proctor_status TEXT NOT NULL DEFAULT 'none' CHECK (proctor_status IN ('none', 'clean', 'warnings', 'flagged', 'cleared'));
ALTER TABLE attempts ADD COLUMN proctor_note TEXT;
ALTER TABLE attempts ADD COLUMN baseline_photo_url TEXT;
ALTER TABLE attempts ADD COLUMN payment_id UUID;
ALTER TABLE answers ADD COLUMN graded_by UUID REFERENCES users(id);

-- Email tokens (verification and password reset). Store only the HASH of the token.
CREATE TABLE email_tokens (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  purpose    TEXT NOT NULL CHECK (purpose IN ('verify_email', 'reset_password')),
  token_hash TEXT NOT NULL,
  code_hash  TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at    TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Team invitations
CREATE TABLE invitations (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  email        TEXT NOT NULL,
  token_hash   TEXT NOT NULL,
  invited_by   UUID NOT NULL REFERENCES users(id),
  expires_at   TIMESTAMPTZ NOT NULL,
  accepted_at  TIMESTAMPTZ,
  revoked_at   TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Plans and subscriptions
CREATE TABLE plans (
  code                  TEXT PRIMARY KEY,
  name                  TEXT NOT NULL,
  price_monthly_kobo    INTEGER NOT NULL DEFAULT 0,
  yearly_discount_percent INTEGER NOT NULL DEFAULT 0,
  max_published_tests   INTEGER,
  max_attempts_per_month INTEGER,
  max_admins            INTEGER,
  allow_full_proctoring BOOLEAN NOT NULL DEFAULT false,
  allow_ai_marking      BOOLEAN NOT NULL DEFAULT false,
  allow_certificates    BOOLEAN NOT NULL DEFAULT false,
  allow_paid_tests      BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE subscriptions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id     UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  plan_code        TEXT NOT NULL REFERENCES plans(code),
  billing_period   TEXT NOT NULL CHECK (billing_period IN ('monthly', 'yearly')),
  status           TEXT NOT NULL CHECK (status IN ('active', 'expired', 'cancelled')),
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end   TIMESTAMPTZ NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Every Paystack payment, for both flows
CREATE TABLE payments (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id   UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id        UUID NOT NULL REFERENCES users(id),
  kind           TEXT NOT NULL CHECK (kind IN ('subscription', 'test_fee')),
  plan_code      TEXT REFERENCES plans(code),
  test_id        UUID REFERENCES tests(id),
  reference      TEXT NOT NULL UNIQUE,
  amount_kobo    INTEGER NOT NULL,
  platform_fee_kobo INTEGER NOT NULL DEFAULT 0,
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed', 'refunded')),
  attempts_used  INTEGER NOT NULL DEFAULT 0,
  billing_period TEXT CHECK (billing_period IN ('monthly', 'yearly')),
  paid_at        TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Question bank
CREATE TABLE bank_questions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id  UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  created_by    UUID NOT NULL REFERENCES users(id),
  type          TEXT NOT NULL CHECK (type IN ('single_choice', 'multiple_choice', 'true_false', 'short_answer', 'theory')),
  question_text TEXT NOT NULL,
  marks         NUMERIC(6,2) NOT NULL DEFAULT 1,
  subject       TEXT,
  tags          TEXT[] NOT NULL DEFAULT '{}',
  image_url     TEXT,
  accepted_answers TEXT[] NOT NULL DEFAULT '{}',
  model_answer  TEXT,
  explanation   TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE bank_options (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_question_id UUID NOT NULL REFERENCES bank_questions(id) ON DELETE CASCADE,
  option_text TEXT NOT NULL,
  is_correct  BOOLEAN NOT NULL DEFAULT false,
  image_url   TEXT,
  position    INTEGER NOT NULL
);

-- Proctoring
CREATE TABLE proctor_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id  UUID NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  event_type  TEXT NOT NULL CHECK (event_type IN
    ('tab_switch', 'fullscreen_exit', 'copy_paste', 'no_face', 'multiple_faces', 'camera_off', 'auto_submitted')),
  details     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE proctor_snapshots (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id  UUID NOT NULL REFERENCES attempts(id) ON DELETE CASCADE,
  image_url   TEXT NOT NULL,
  cloudinary_public_id TEXT NOT NULL,
  flagged     BOOLEAN NOT NULL DEFAULT false,
  reason      TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Certificates
CREATE TABLE certificates (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id         UUID NOT NULL UNIQUE REFERENCES attempts(id) ON DELETE CASCADE,
  certificate_number TEXT NOT NULL UNIQUE,
  issued_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_email_tokens_user ON email_tokens(user_id);
CREATE INDEX idx_payments_workspace ON payments(workspace_id);
CREATE INDEX idx_payments_user_test ON payments(user_id, test_id);
CREATE INDEX idx_subscriptions_workspace ON subscriptions(workspace_id, status);
CREATE INDEX idx_bank_questions_workspace ON bank_questions(workspace_id);
CREATE INDEX idx_proctor_events_attempt ON proctor_events(attempt_id);
CREATE INDEX idx_proctor_snapshots_attempt ON proctor_snapshots(attempt_id);

-- Seed the plans (prices in kobo, editable later)
INSERT INTO plans (code, name, price_monthly_kobo, yearly_discount_percent, max_published_tests, max_attempts_per_month, max_admins,
                   allow_full_proctoring, allow_ai_marking, allow_certificates, allow_paid_tests) VALUES
  ('free', 'Free', 0, 0, 3, 30, 1, false, false, false, false),
  ('pro', 'Pro', 1500000, 15, 25, 500, 5, true, true, true, true),
  ('business', 'Business', 5000000, 20, NULL, 5000, NULL, true, true, true, true);

-- Outgoing mail for the built in dev inbox
CREATE TABLE IF NOT EXISTS mail_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  html TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_mail_messages_created ON mail_messages(created_at DESC);

-- AI marking usage log
CREATE TABLE IF NOT EXISTS ai_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  question_id UUID REFERENCES questions(id) ON DELETE SET NULL,
  model TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
