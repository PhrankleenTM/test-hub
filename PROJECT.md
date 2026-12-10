# TestHub (working name)

> Read this file first. It describes the whole project and where work stopped.

## 1. Overview

TestHub is a web-based Computer-Based Test (CBT) SaaS. A Test Setter (admin) signs up and gets a private workspace where they build and publish tests (objective and theory questions), and grade results. A Test Taker signs up under one workspace link, takes timed tests, and views results. Each workspace is isolated: one workspace can never see another's data.

Source brief: `CBT-SaaS-MVP-PRD.md` (full scope, phased build plan) and `AGENT-CONFIG.md` (working rules).

## 2. Current Status

- Stage: Building
- Last updated: 2026-12-09
- Last completed step: Phase 5 email. Verification by code or link, resend cooldown, password reset, and the pages for both. Unverified users are blocked from publishing and starting tests. Also polished the remaining screens.
- Currently working on: nothing, waiting for approval to start Phase 6

## 3. Next Steps

1. Approve Phase 6: question power features (images, short answer, negative marking, partial credit, random pools, question bank, bulk import).
2. Add a real Resend API key to `server/.env` to send live emails.

## 4. Tech Stack

| Part | Choice | Notes |
|------|--------|-------|
| Front end | React 18 + Vite + TypeScript | Fixed by PRD |
| Routing | React Router v6 | |
| Styling | Tailwind CSS | |
| Server data | TanStack Query | |
| Back end | Node.js + Express (TypeScript) | |
| Database | Neon (serverless PostgreSQL) | Owner requirement |
| DB access | `pg` with plain SQL | No ORM |
| Auth | JWT in httpOnly cookie + bcryptjs | |
| Validation | Zod | |
| Email | Resend | |
| Payments | Paystack (NGN) | |
| File storage | Cloudinary | |
| Charts | Recharts | |
| Certificates | pdf-lib | |
| Scheduled jobs | node-cron | |
| AI marking | Anthropic API | |

## 5. Folder Structure

```
CBT/
  PROJECT.md            <- project log and source of truth
  README.md             <- setup and run instructions
  .gitignore
  server/               <- Express API
    .env.example
    package.json
    tsconfig.json
    sql/schema.sql      <- full database schema (base + extended)
    src/
      config.ts         <- reads environment variables
      db.ts             <- Neon connection pool and query helper
      app.ts            <- Express app, middleware and routes
      index.ts          <- starts the server
      middleware/
        requireAuth.ts  <- checks the login cookie
        requireRole.ts  <- checks admin or test_taker
        errorHandler.ts <- turns errors into JSON
      routes/
        auth.routes.ts  <- signup, login, logout, me
        email-auth.routes.ts <- verify email, resend, forgot and reset password
        workspace.routes.ts <- public workspace lookup
        tests.routes.ts <- admin test CRUD, publish, close
        questions.routes.ts <- admin question CRUD, move
        attempts.routes.ts <- taker tests, attempts, answers, submit, events
        results.routes.ts <- taker result review and admin results, grading, takers
      services/
        grading.ts      <- pure marking function
        attemptTimer.ts <- seconds left and expiry helpers
        email.ts        <- Resend wrapper that never throws
      emails/
        verifyEmail.ts  <- verification email html
        resetPassword.ts <- reset email html
      utils/
        slug.ts         <- makes workspace slugs
        validators.ts   <- Zod schemas
  client/               <- React app (Vite)
    .env.example
    vite.config.ts      <- React and Tailwind plugins
    src/
      main.tsx          <- providers and app entry
      App.tsx           <- all routes
      index.css         <- Tailwind import and primary colour
      api/
        client.ts       <- one fetch wrapper
        auth.api.ts     <- auth calls
        tests.api.ts    <- admin test calls
        questions.api.ts <- admin question calls
        attempts.api.ts <- taker test and attempt calls
        results.api.ts  <- admin results and grading calls
      context/
        AuthContext.tsx <- who is logged in
      components/
        layout/ProtectedRoute.tsx, Logo.tsx, AuthLayout.tsx, AdminHeader.tsx, VerifyBanner.tsx
        ui/Button.tsx, Input.tsx, ErrorMessage.tsx, Badge.tsx, Card.tsx, Spinner.tsx, EmptyState.tsx
        admin/TestSettingsForm.tsx, AdminQuestionList.tsx, QuestionForm.tsx
        test/TimerBar.tsx, QuestionNavigator.tsx, OptionList.tsx, QuestionCard.tsx
      hooks/useAutosave.ts
      utils/formatTime.ts, csv.ts, tokens.ts
      pages/
        public/ LandingPage, AdminSignupPage, AdminLoginPage, WorkspaceHomePage, TakerSignupPage, TakerLoginPage, VerifyEmailPage, ForgotPasswordPage, ResetPasswordPage
        admin/AdminDashboardPage.tsx, TestEditorPage.tsx, QuestionEditorPage.tsx, TestResultsPage.tsx, GradeAttemptPage.tsx, TakersListPage.tsx
        taker/TakerDashboardPage.tsx, TestInstructionsPage.tsx, TakeTestPage.tsx, ResultPage.tsx
        NotFoundPage.tsx
      types/index.ts    <- shared types
```

## 6. Features

Full list lives in the PRD (Sections 6 and 13A). Nothing built yet.

| Feature | Status | Where it lives |
|---------|--------|----------------|
| Admin signup with workspace | Done | `server/src/routes/auth.routes.ts`, `client/src/pages/public/AdminSignupPage.tsx` |
| Login, logout, session restore | Done | `auth.routes.ts`, `AuthContext.tsx` |
| Taker signup under a workspace | Done | `auth.routes.ts`, `TakerSignupPage.tsx` |
| Workspace public page and lookup | Done | `workspace.routes.ts`, `WorkspaceHomePage.tsx` |
| Role protected pages | Done | `ProtectedRoute.tsx` |
| Admin dashboard with workspace link | Done | `AdminDashboardPage.tsx` |
| Test CRUD, publish, close | Done | `server/src/routes/tests.routes.ts`, `client/src/pages/admin/TestEditorPage.tsx` |
| Question CRUD, reorder, options | Done | `server/src/routes/questions.routes.ts`, `QuestionEditorPage.tsx` |
| Taking tests | Done | `server/src/routes/attempts.routes.ts`, `client/src/pages/taker/TakeTestPage.tsx` |
| Autosave and timer | Done | `useAutosave.ts`, `TimerBar.tsx` |
| Auto-marking on submit | Done | `server/src/services/grading.ts` |
| Results and grading | Done | `server/src/routes/results.routes.ts`, `client/src/pages/admin/TestResultsPage.tsx`, `GradeAttemptPage.tsx` |
| Takers list | Done | `TakersListPage.tsx` |
| Taker result review | Done | `ResultPage.tsx` |
| Email verification and reset | Done | `server/src/routes/email-auth.routes.ts`, `client/src/pages/public/VerifyEmailPage.tsx`, `ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx` |
| Question power features | Not started | Phase 6 |
| Extended features (email, payments, proctoring and more) | Not started | Phases 5 to 10 |

## 7. Database

The full schema is applied to a new Neon project (`TestHub`, project id `lively-unit-97748094`, database `testhub`, region aws-us-east-2). The SQL lives in `server/sql/schema.sql`.

Tables: workspaces, users, tests, questions, options, attempts, answers, email_tokens, invitations, plans, subscriptions, payments, bank_questions, bank_options, proctor_events, proctor_snapshots, certificates. The three plans (free, pro, business) are seeded.

## 8. API / Routes

| Method | Path | Status | Purpose |
|--------|------|--------|---------|
| GET | `/api/health` | Done | Checks the server and database (`SELECT 1`) |
| POST | `/api/auth/admin/signup` | Done | Creates workspace and owner, sets cookie |
| POST | `/api/auth/taker/signup` | Done | Creates taker in one workspace, sets cookie |
| POST | `/api/auth/login` | Done | Login for admins (slug optional) and takers (slug required) |
| POST | `/api/auth/logout` | Done | Clears the cookie |
| GET | `/api/auth/me` | Done | Current user and workspace |
| GET | `/api/workspaces/:slug` | Done | Public workspace name and slug |
| GET | `/api/admin/tests` | Done | List tests with question and attempt counts |
| POST | `/api/admin/tests` | Done | Create a draft test |
| GET | `/api/admin/tests/:testId` | Done | Test with questions and options |
| PUT | `/api/admin/tests/:testId` | Done | Update settings (locked fields after publish) |
| DELETE | `/api/admin/tests/:testId` | Done | Delete a draft test with no attempts |
| POST | `/api/admin/tests/:testId/publish` | Done | Validate questions and publish |
| POST | `/api/admin/tests/:testId/close` | Done | Close a published test |
| POST | `/api/admin/tests/:testId/questions` | Done | Add a question with options |
| GET | `/api/admin/questions/:questionId` | Done | One question for the editor |
| PUT | `/api/admin/questions/:questionId` | Done | Update a question and replace options |
| DELETE | `/api/admin/questions/:questionId` | Done | Delete and close the position gap |
| POST | `/api/admin/questions/:questionId/move` | Done | Move a question up or down |
| GET | `/api/taker/tests` | Done | Published tests with my status and attempts used |
| GET | `/api/taker/tests/:testId` | Done | Test info for the instructions page |
| POST | `/api/taker/tests/:testId/start` | Done | Start or resume an attempt (transaction) |
| GET | `/api/taker/attempts/:attemptId` | Done | Questions in my order, saved answers, seconds left |
| PUT | `/api/taker/attempts/:attemptId/answers/:questionId` | Done | Upsert one answer, returns seconds left |
| POST | `/api/taker/attempts/:attemptId/submit` | Done | Final submit and auto-marking |
| POST | `/api/taker/attempts/:attemptId/event` | Done | Record a tab switch |
| GET | `/api/taker/attempts/:attemptId/result` | Done | Result summary and review, respecting release rules |
| GET | `/api/admin/tests/:testId/attempts` | Done | Attempts for one test with scores and theory progress |
| POST | `/api/admin/tests/:testId/release-results` | Done | Release results to takers |
| GET | `/api/admin/attempts/:attemptId` | Done | One attempt with every question for grading |
| PUT | `/api/admin/attempts/:attemptId/grade` | Done | Save theory marks, recompute totals, set status |
| GET | `/api/admin/takers` | Done | All takers in the workspace |
| POST | `/api/auth/verify-email` | Done | Verify by token or 6 digit code |
| POST | `/api/auth/resend-verification` | Done | Resend, 60 second cooldown |
| POST | `/api/auth/forgot-password` | Done | Always the same reply |
| POST | `/api/auth/reset-password` | Done | New password, ends old sessions |

The full planned endpoint list is in the PRD (Section 8 and 13A.14).

## 9. Environment Variables

Planned names only (from the PRD): `PORT`, `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, `NODE_ENV`, `RESEND_API_KEY`, `EMAIL_FROM`, `APP_URL`, `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY`, `PLATFORM_COMMISSION_PERCENT`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `SNAPSHOT_RETENTION_DAYS`, `ANTHROPIC_API_KEY`, `AI_MARKING_MODEL`, `VITE_API_URL`, `VITE_CLOUDINARY_CLOUD_NAME`.

## 10. How to Run

Server:

```
cd server
npm install
npm run dev
```

API at http://localhost:5000. Health check: http://localhost:5000/api/health

Client:

```
cd client
npm install
npm run dev
```

App at http://localhost:5173. Build check: `npm run build`.

## 11. Decisions

- 2026-12-09: Use the PRD as the single brief for the build. All sections, including extended scope, are in scope.
- 2026-12-09: Project root is the CBT folder itself, with `server/` and `client/` inside it.
- 2026-12-09: Create a new Neon project for the database.
- 2026-12-09: Use npm as the package manager.
- 2026-12-09: Use git and commit after each approved phase.
- 2026-12-09: Start with Phase 0 (Setup).
- 2026-12-09: Run the entire schema (base plus extended) at once, and run it myself through the `pg` connection instead of the Neon SQL Editor.
- 2026-12-09: Tailwind CSS v4 with the Vite plugin, primary colour `#1d4ed8` set in `client/src/index.css`.
- 2026-12-09: TypeScript `nodenext` module resolution on the server, because TypeScript 7 removed the old `node` resolution.
- 2026-12-10: The owner asked for a more beautiful, modern and minimalist UI. Added a small design system (logo, auth layout, card, badge, spinner, empty state, button variants) and applied it to the main pages.

## 12. Open Questions

1. Product name: keep "TestHub" for now? (PRD says it is a placeholder.)
2. Resend API key: needed in `server/.env` before real emails can be sent. Without it emails are only logged.

## 13. Known Issues

- Deleting a workspace fails if any answer has `graded_by` set, because `answers.graded_by` has no ON DELETE rule. To be handled when workspace deletion is built (Phase 7).

## 14. Change Log

### 2026-12-10 Phase 5: email and more UI polish
- What changed: Added email verification by 6 digit code or link, resend with a 60 second cooldown, forgot and reset password, and hash-only single-use tokens. Unverified users cannot publish tests or start attempts, and a password change ends old sessions. Added verification, reset and forgot pages plus banners. Polished the test editor, question editor, instructions and not found pages.
- Files touched: `server/src/{config.ts, app.ts, middleware/requireAuth.ts, routes/auth.routes.ts, routes/email-auth.routes.ts, routes/tests.routes.ts, routes/attempts.routes.ts, services/email.ts, emails/*, utils/tokens.ts, utils/validators.ts}`, `client/src/{App.tsx, types/index.ts, api/auth.api.ts, components/layout/*, pages/*, index.css}`.
- Approved by owner: yes

### 2026-12-10 Phase 4: results, grading and UI refresh
- What changed: Added admin results table (search, status filter, CSV export), theory grading with total recompute and status rules, release results, full taker result review, and the takers list. Refreshed the UI with a shared design system and redesigned the landing, auth, dashboard and result pages.
- Files touched: `server/src/{app.ts, routes/results.routes.ts, utils/validators.ts}`, `client/src/{App.tsx, types/index.ts, api/results.api.ts, utils/csv.ts, components/{ui,layout,admin,test}/*, pages/*}`.
- Approved by owner: yes

### 2026-12-09 Phase 3: taking tests
- What changed: Added the taker test list, instructions, start or resume attempt, attempt loading with server order and option shuffling, answer autosave, server-authoritative timer with auto-submit, tab-switch events, final submit with automatic objective marking, and a result summary page. Tested the full flow plus expiry, role checks and tenant isolation.
- Files touched: `server/src/{app.ts, routes/attempts.routes.ts, routes/results.routes.ts, services/grading.ts, services/attemptTimer.ts, utils/validators.ts}`, `client/src/{App.tsx, types/index.ts, api/attempts.api.ts, hooks/useAutosave.ts, utils/formatTime.ts, components/test/*, pages/taker/*}`.
- Approved by owner: yes

### 2026-12-09 Phase 2: test and question management
- What changed: Added admin test CRUD with publish and close validation, question CRUD with options, reordering and position maintenance. Added the admin dashboard test list and create form, the test editor and the question editor. Tested the API end to end.
- Files touched: `server/src/{app.ts, routes/tests.routes.ts, routes/questions.routes.ts, utils/validators.ts}`, `client/src/{App.tsx, types/index.ts, api/tests.api.ts, api/questions.api.ts, components/admin/*, pages/admin/*}`.
- Approved by owner: yes

### 2026-12-09 Phase 1: auth and workspaces
- What changed: Added auth API (admin signup, taker signup, login, logout, me), public workspace lookup, Zod validation, JWT cookie auth, role middleware, error handler. Added client auth context, fetch wrapper, protected routes and all auth pages. Tested every endpoint and the error codes.
- Files touched: `server/src/{app.ts, middleware/*, routes/*, utils/*}`, `client/src/{App.tsx, main.tsx, api/*, context/*, components/*, pages/*, types/*}`.
- Approved by owner: yes

### 2026-12-09 Phase 0: project setup
- What changed: Initialised git, created the server and client, installed dependencies, created a Neon project, applied the full schema, added `/api/health`, added README and gitignore.
- Files touched: `README.md`, `.gitignore`, `server/package.json`, `server/tsconfig.json`, `server/.env.example`, `server/sql/schema.sql`, `server/src/config.ts`, `server/src/db.ts`, `server/src/app.ts`, `server/src/index.ts`, `client/*` (Vite scaffold, Tailwind, router and query packages).
- Approved by owner: yes

### 2026-12-09 Project started
- What changed: Created `PROJECT.md` after reading the PRD and agent rules.
- Files touched: `PROJECT.md`
- Approved by owner: yes (allowed by Rule 3)
