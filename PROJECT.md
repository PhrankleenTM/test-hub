# TestHub (working name)

> Read this file first. It describes the whole project and where work stopped.

## 1. Overview

TestHub is a web-based Computer-Based Test (CBT) SaaS. One account can belong to many workspaces, so a person running tests for several institutions logs in once and switches between them. Inside a workspace, a Test Setter (admin) builds and publishes tests (objective and theory questions) and grades results. A Test Taker signs up under one workspace link, takes timed tests, and views results. Each workspace is isolated: one workspace can never see another's data.

Source brief: `CBT-SaaS-MVP-PRD.md` (full scope, phased build plan) and `AGENT-CONFIG.md` (working rules). The multi-workspace account model is an owner change made on 2026-12-11 and replaces the PRD rule that a user belongs to exactly one workspace.

## 2. Current Status

- Stage: Live-ish demo (payments off)
- Last updated: 2026-12-13
- Last completed step: Closing the MVP gaps. Notification emails (welcome, grade request, result released, payment receipt), admin test preview, workspace deletion, access-code rate limiting and question images in the review and grading pages. Payments stay off behind one flag.
- Currently working on: nothing. The MVP is complete, waiting for the owner checks.

## 3. Next Steps

1. Owner checks in `CHECKLIST.md`: webcam proctoring, phone layout, PWA install, CSV in Excel, and a live AI suggestion with a key.
2. When payments are needed, set `PAYMENTS_ENABLED=true` and add the Paystack keys. No code changes needed.
3. Optional improvements later: further bundle splitting and more UI polish.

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
| Email | Our own mail provider | Local inbox in the database, SMTP when configured |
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
        requireAuth.ts  <- checks the login cookie and current membership role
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
        bank.routes.ts  <- question bank and copies
        import.routes.ts <- template, preview and confirm
        uploads.routes.ts <- signed Cloudinary uploads
        dev-mail.routes.ts <- development inbox (not in production)
        team.routes.ts  <- team, invitations and accepting an invite
        workspace.routes.ts <- public lookup and owner branding
        billing.routes.ts <- plans, checkout, payouts, earnings, refunds
        payments.routes.ts <- taker payment for a paid test
        webhooks.routes.ts <- signed Paystack webhook
        proctoring.routes.ts <- taker events, snapshots, baseline, admin review
        analytics.routes.ts <- overview, test stats, taker progress
        ai.routes.ts    <- AI suggested theory marks
        certificates.routes.ts <- pdf download and public verify
      services/
        grading.ts      <- pure marking function
        attemptTimer.ts <- seconds left and expiry helpers
        email.ts        <- local inbox plus optional SMTP
        smtp.ts         <- small SMTP client, no extra library
        paystack.ts     <- Paystack api calls
        subscriptions.ts <- activates plans from successful payments
        planLimits.ts   <- plan limits and monthly usage
        attemptService.ts <- shared submit and marking
        proctoring.ts   <- violation counts and auto-submit
        cloudinary.ts   <- upload signing, signed views, deletion
        certificates.ts <- certificate creation and pdf
        importParser.ts <- spreadsheet row parsing and validation
      emails/
        verifyEmail.ts  <- verification email html
        resetPassword.ts <- reset email html
        invitation.ts   <- team invite email html
      jobs/
        scheduler.ts    <- daily plan expiry, reminders and snapshot cleanup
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
        bank.api.ts     <- bank, copy and save calls
        import.api.ts   <- template, preview and confirm
        uploads.api.ts  <- signed upload call
        devMail.api.ts  <- dev inbox calls
        team.api.ts     <- team and invite calls
        billing.api.ts  <- billing, banks, payout and earnings calls
        payments.api.ts <- taker payment calls
        proctoring.api.ts <- events, snapshots and review calls
        analytics.api.ts <- overview, test stats and progress
        ai.api.ts       <- AI mark suggestions
        certificates.api.ts <- verify and download
      context/
        AuthContext.tsx <- who is logged in
      components/
        layout/ProtectedRoute.tsx, Logo.tsx, AuthLayout.tsx, AdminLayout.tsx, WorkspaceSwitcher.tsx, VerifyBanner.tsx
        ui/Button.tsx, Input.tsx, ErrorMessage.tsx, Badge.tsx, Card.tsx, Spinner.tsx, EmptyState.tsx, ImageUpload.tsx
        admin/TestSettingsForm.tsx, AdminQuestionList.tsx, QuestionForm.tsx, AddFromBank.tsx
        test/TimerBar.tsx, QuestionNavigator.tsx, OptionList.tsx, QuestionCard.tsx
        proctor/FullscreenGuard.tsx, ViolationBanner.tsx, CameraPreview.tsx, FaceMonitor.tsx
      hooks/useAutosave.ts, useWorkspaceBranding.ts, useCamera.ts, useFullscreen.ts
      utils/formatTime.ts, csv.ts, tokens.ts, sessionHome.ts, money.ts
      pages/
        AccountDashboardPage.tsx
        public/ LandingPage, AdminSignupPage, AdminLoginPage, WorkspaceHomePage, TakerSignupPage, TakerLoginPage, VerifyEmailPage, ForgotPasswordPage, ResetPasswordPage, AcceptInvitePage, DevMailPage
        admin/AdminDashboardPage.tsx, TestEditorPage.tsx, QuestionEditorPage.tsx, TestResultsPage.tsx, GradeAttemptPage.tsx, TakersListPage.tsx, QuestionBankPage.tsx, ImportQuestionsPage.tsx, TeamPage.tsx, BrandingPage.tsx, BillingPage.tsx, BillingCallbackPage.tsx, EarningsPage.tsx, ProctoringReviewPage.tsx, AnalyticsPage.tsx
        taker/TakerDashboardPage.tsx, TestInstructionsPage.tsx, TakeTestPage.tsx, ResultPage.tsx, PayForTestPage.tsx, PaymentCallbackPage.tsx, CameraCheckPage.tsx, TakerProgressPage.tsx
        public/ ... includes VerifyCertificatePage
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
| Multi-workspace accounts | Done | `memberships` table, `AuthContext.tsx`, `AccountDashboardPage.tsx` |
| Workspace switcher and admin sidebar | Done | `WorkspaceSwitcher.tsx`, `AdminLayout.tsx` |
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
| Own mail provider and dev inbox | Done | `server/src/services/{email,smtp}.ts`, `server/src/routes/dev-mail.routes.ts`, `client/src/pages/public/DevMailPage.tsx` |
| Question power features | Done | `QuestionForm.tsx`, `QuestionBankPage.tsx`, `ImportQuestionsPage.tsx`, `server/src/services/importParser.ts` |
| Team, access codes, branding | Done | `server/src/routes/team.routes.ts`, `client/src/pages/admin/TeamPage.tsx`, `BrandingPage.tsx` |
| Plans, subscriptions and limits | Done | `server/src/services/{planLimits,subscriptions,paystack}.ts`, `client/src/pages/admin/BillingPage.tsx` |
| Paid tests and earnings | Done | `payments.routes.ts`, `EarningsPage.tsx`, `PayForTestPage.tsx` |
| Proctoring (basic and full) | Done | `server/src/routes/proctoring.routes.ts`, `client/src/components/proctor/*` |
| Proctoring review | Done | `ProctoringReviewPage.tsx` |
| Analytics | Done | `server/src/routes/analytics.routes.ts`, `client/src/pages/admin/AnalyticsPage.tsx`, `TakerProgressPage.tsx` |
| Certificates | Done | `server/src/services/certificates.ts`, `client/src/pages/public/VerifyCertificatePage.tsx` |
| AI assisted marking | Done (needs API key) | `server/src/routes/ai.routes.ts`, `client/src/pages/admin/GradeAttemptPage.tsx` |
| PWA, rate limiting, error boundary | Done | `client/public/{manifest.webmanifest,sw.js}`, `server/src/app.ts`, `ErrorBoundary.tsx` |
| Notification emails | Done | `server/src/emails/*`, `server/src/services/attemptService.ts` |
| Admin test preview | Done | `client/src/pages/admin/PreviewTestPage.tsx` |
| Workspace deletion | Done | `server/src/routes/workspace.routes.ts`, `BrandingPage.tsx` |
| Payments and plans | Not started | Phase 8 |
| Extended features (email, payments, proctoring and more) | Not started | Phases 5 to 10 |

## 7. Database

The full schema is applied to a new Neon project (`TestHub`, project id `lively-unit-97748094`, database `testhub`, region aws-us-east-2). The SQL lives in `server/sql/schema.sql`. Existing databases also run `server/sql/migration_multi_workspace.sql`, which adds the `memberships` table, merges duplicate emails into one account, and removes the workspace columns from `users`.

Tables: workspaces, users (global accounts), memberships (account + workspace + role + candidate ID), tests, questions, options, attempts, answers, email_tokens, invitations, plans, subscriptions, payments, bank_questions, bank_options, proctor_events, proctor_snapshots, certificates. The three plans (free, pro, business) are seeded.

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
| POST | `/api/auth/workspace` | Done | Create a workspace for the account |
| POST | `/api/auth/switch-workspace` | Done | Change the active workspace |
| GET | `/api/auth/activity` | Done | Recent attempts across workspaces |
| PUT | `/api/auth/profile` | Done | Update name and profile photo |
| PUT | `/api/auth/password` | Done | Change password, keeps this session |
| GET/POST/PUT/DELETE | `/api/admin/bank/questions...` | Done | Question bank with search and filters |
| POST | `/api/admin/tests/:testId/questions/from-bank` | Done | Copy bank questions into a draft test |
| POST | `/api/admin/questions/:questionId/save-to-bank` | Done | Copy a question to the bank |
| GET | `/api/admin/import/template` | Done | Download the CSV or XLSX template |
| POST | `/api/admin/import/preview` | Done | Parse a file, report errors, save nothing |
| POST | `/api/admin/import/confirm` | Done | Import valid rows into a test or the bank |
| POST | `/api/uploads/sign` | Done | Signed Cloudinary upload (needs credentials) |
| GET | `/api/dev/mail` | Done | Recent mail in development only |
| GET | `/api/dev/mail/:id` | Done | One mail with its html, development only |
| GET | `/api/admin/team` | Done | Members and pending invitations |
| POST | `/api/admin/team/invite` | Done | Owner invites an admin |
| DELETE | `/api/admin/team/invitations/:id` | Done | Owner revokes an invitation |
| DELETE | `/api/admin/team/members/:userId` | Done | Owner removes an invited admin |
| POST | `/api/auth/accept-invite` | Done | Accept an invitation and log in |
| PUT | `/api/admin/workspace/branding` | Done | Owner updates logo, colour, message, contact |
| DELETE | `/api/admin/workspace` | Done | Owner deletes the workspace and its data |
| GET | `/api/billing` | Done | Plan, usage, plans and payout info |
| POST | `/api/billing/checkout` | Done | Start a plan checkout |
| GET | `/api/billing/verify` | Done | Verify and activate a plan payment |
| GET | `/api/billing/banks` | Done | Banks for payouts |
| POST | `/api/billing/payout-account` | Done | Create the Paystack subaccount |
| GET | `/api/billing/earnings` | Done | Paid test payments and totals |
| POST | `/api/admin/payments/:id/mark-refunded` | Done | Manual refund marker |
| POST | `/api/taker/tests/:testId/pay` | Done | Start checkout for a paid test |
| GET | `/api/taker/payments/verify` | Done | Verify a test payment |
| POST | `/api/webhooks/paystack` | Done | Signed Paystack webhook with the raw body |
| POST | `/api/taker/attempts/:attemptId/proctor-event` | Done | Record a violation, may auto-submit |
| POST | `/api/taker/attempts/:attemptId/snapshot` | Done | Save a snapshot reference |
| POST | `/api/taker/attempts/:attemptId/baseline` | Done | Save the baseline photo |
| GET | `/api/admin/attempts/:attemptId/proctoring` | Done | Events, counts and signed snapshot views |
| PUT | `/api/admin/attempts/:attemptId/proctor-status` | Done | Mark cleared or flagged with a note |
| GET | `/api/admin/analytics/overview` | Done | Workspace numbers and 30 day attempts |
| GET | `/api/admin/tests/:testId/analytics` | Done | Score summary, distribution and question stats |
| GET | `/api/taker/progress` | Done | Taker score history |
| GET | `/api/taker/attempts/:attemptId/certificate` | Done | Certificate PDF |
| GET | `/api/public/certificates/:number` | Done | Public certificate check |
| POST | `/api/admin/answers/:answerId/ai-suggest` | Done | AI suggested marks and feedback |

The full planned endpoint list is in the PRD (Section 8 and 13A.14).

## 9. Environment Variables

Planned names only (from the PRD): `PORT`, `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, `NODE_ENV`, `EMAIL_FROM`, `APP_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `PAYMENTS_ENABLED`, `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY`, `PLATFORM_COMMISSION_PERCENT`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `SNAPSHOT_RETENTION_DAYS`, `ANTHROPIC_API_KEY`, `AI_MARKING_MODEL`, `VITE_API_URL`, `VITE_CLOUDINARY_CLOUD_NAME`.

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
- 2026-12-13: Owner asked to switch payments off for the demonstration. Implemented as one flag, `PAYMENTS_ENABLED` (default false). When off, `getWorkspacePlan` returns an unlimited demo plan, paid tests need no purchase, and payment screens are hidden. Setting it to true restores all the existing payment code.
- 2026-12-10: The owner asked for a more beautiful, modern and minimalist UI. Added a small design system (logo, auth layout, card, badge, spinner, empty state, button variants) and applied it to the main pages.
- 2026-12-12: Owner changed the account model. One global account can belong to many workspaces with a different role in each. Login is global with a workspace switcher. Existing data was migrated. Taker signup with an existing email logs the person in and joins the workspace. The account dashboard shows profile, workspaces, plans, activity and password.

## 12. Open Questions

1. Product name: keep "TestHub" for now? (PRD says it is a placeholder.)
2. Paystack secret and public keys: needed for live checkout. The webhook and activation were tested locally, but no real payment has been made.
3. Anthropic API key and model name (`ANTHROPIC_API_KEY`, `AI_MARKING_MODEL`): needed for AI marking suggestions. The endpoint is built and gated, but no live model call was made.

## 13. Known Issues

- Camera and face detection in the browser still need a real webcam test by the owner. The server side, snapshot upload and signed review were tested.

## 14. Change Log

### 2026-12-13 Deployment preparation
- What changed: Added Vercel SPA rewrites, a Render blueprint and a deployment guide. Cookies switch to cross-site in production and Express trusts the host proxy, which Vercel plus Render needs.
- Files touched: `client/vercel.json`, `render.yaml`, `README.md`, `server/src/{app.ts, routes/{auth,workspace}.routes.ts}`.
- Approved by owner: yes

### 2026-12-13 Closing the MVP gaps
- What changed: Added the missing notification emails, the admin test preview, workspace deletion (with the foreign key handled), access-code rate limiting, and question and option images in the taker review and admin grading pages. Payment screens and routes are now hidden entirely when `PAYMENTS_ENABLED` is false.
- Files touched: `server/src/{routes/{attempts,results,workspace}.routes.ts, services/{attemptService,subscriptions}.ts, emails/{welcome,resultReleased,attemptToGrade,paymentReceipt}.ts}`, `client/src/{App.tsx, types/index.ts, api/auth.api.ts, pages/{admin/{PreviewTestPage,BrandingPage,GradeAttemptPage},taker/ResultPage,AccountDashboardPage}}`.
- Approved by owner: yes

### 2026-12-13 Full visual pass on taker screens
- What changed: Redesigned the test-taking screen (progress bar, timer pill, lettered options, larger question text, clearer actions), the instructions page (gradient header, meta tiles, badges) and the taker test cards. Added scroll padding for sticky headers and kept keyboard focus visible.
- Files touched: `client/src/{index.css, components/test/{TimerBar,OptionList,QuestionCard,QuestionNavigator}.tsx, pages/taker/{TakeTestPage,TestInstructionsPage,TakerDashboardPage}.tsx}`.
- Approved by owner: yes

### 2026-12-13 Dashboard and design system upgrade
- What changed: Applied the ui-ux-pro-max recommended direction to the dashboard and shared UI. Gradient hero with glass stat cards, an orange accent CTA, quick action tiles and richer test cards. Charts now use gradient area and bar fills with cleaner axes and tooltips. Sticky glass headers, plus button and input hover states.
- Files touched: `client/src/{index.css, components/{ui/{Button,Input}, layout/AdminLayout}, pages/admin/{AdminDashboardPage,AnalyticsPage}, pages/taker/TakerProgressPage}`.
- Approved by owner: yes

### 2026-12-13 UI optimization with the ui-ux-pro-max skill
- What changed: Added Plus Jakarta Sans, a global visible focus ring, pointer cursors for buttons, 44px touch targets on mobile, reduced-motion support, an accessible submit dialog (role, Escape, autofocus), a skip link, and image display in the taker question and options. Lazy-loaded the heavy pages, which cut the main bundle from about 1 MB to 438 KB.
- Files touched: `client/src/{index.css, App.tsx, components/{ui/{Button,icons}.tsx, layout/AdminLayout.tsx, test/{QuestionCard,OptionList}.tsx}, pages/taker/TakeTestPage.tsx}`.
- Approved by owner: yes

### 2026-12-13 Landing page and auth redesign
- What changed: The landing page now reflects the logged in state (Go to dashboard instead of feeling logged out), and has a richer hero with a product preview, feature grid, how it works, and a call to action. Auth pages got a branded side panel. Admin and account dashboards got greeting banners.
- Files touched: `client/src/{pages/public/LandingPage.tsx, components/layout/AuthLayout.tsx, components/ui/icons.tsx, pages/admin/AdminDashboardPage.tsx, pages/AccountDashboardPage.tsx, index.css}`.
- Approved by owner: yes

### 2026-12-13 Payments switched off for the demo
- What changed: Added the `PAYMENTS_ENABLED` flag. When off, every workspace uses an unlimited demo plan, priced tests start without payment, and the payment UI is hidden.
- Files touched: `server/src/{config.ts, services/planLimits.ts, routes/{attempts,payments,billing,auth,team}.routes.ts}`, `client/src/{types/index.ts, context/AuthContext.tsx, api/team.api.ts, components/{layout,admin}/*, pages/*}`, `.env.example`.
- Approved by owner: yes

### 2026-12-12 Phase 11: polish
- What changed: Added the PWA manifest, icons and a service worker that caches only static files, auth rate limiting, a render error boundary, automatic retry for failed autosaves, a demo seed script, README updates and `CHECKLIST.md`.
- Files touched: `server/src/app.ts`, `server/package.json`, `server/scripts/seed.js`, `client/{index.html, public/{manifest.webmanifest,sw.js,icon.svg}, src/{main.tsx, hooks/useAutosave.ts, components/layout/ErrorBoundary.tsx}}`, `README.md`, `CHECKLIST.md`.
- Approved by owner: yes

### 2026-12-12 Phase 10: analytics, certificates and AI marking
- What changed: Added workspace and per test analytics with charts, taker progress, certificate creation with a PDF download and a public verification page, and AI suggested marks for theory answers (plan gated and rate limited).
- Files touched: `server/src/{app.ts, config.ts, routes/{analytics,ai,certificates,results,tests}.routes.ts, services/certificates.ts, utils/validators.ts, sql/schema.sql}`, `client/src/{App.tsx, types/index.ts, api/{analytics,ai,certificates}.api.ts, pages/*, components/{layout,admin}/*}`.
- Approved by owner: yes

### 2026-12-12 Phase 9: proctoring
- What changed: Added basic proctoring (fullscreen, blocked actions, violation counts, auto-submit at the limit) and full proctoring (camera check, baseline photo, MediaPipe face checks, authenticated snapshots). Added the admin review page with decisions, a proctoring column in results, and snapshot retention. The shared submit logic moved to a service.
- Files touched: `server/src/{app.ts, config.ts, routes/{attempts,proctoring,uploads}.routes.ts, services/{attemptService,proctoring,cloudinary}.ts, jobs/scheduler.ts, utils/validators.ts}`, `client/src/{App.tsx, types/index.ts, api/{attempts,proctoring,uploads}.api.ts, hooks/{useCamera,useFullscreen}.ts, components/proctor/*, pages/{taker,admin}/*, public/models/*, public/mediapipe-wasm/*}`.
- Approved by owner: yes

### 2026-12-12 Phase 8: payments and plans
- What changed: Added workspace plans and subscriptions, plan limit checks (published tests, monthly attempts, admins, paid tests), Paystack checkout and a signed idempotent webhook, paid tests with purchase entitlement and refunds, payout account setup, and the billing and earnings pages.
- Files touched: `server/sql/schema.sql`, `server/src/{app.ts, index.ts, config.ts, routes/{billing,payments,webhooks,tests,attempts,team}.routes.ts, services/{paystack,subscriptions,planLimits}.ts, jobs/scheduler.ts, utils/validators.ts}`, `client/src/{App.tsx, types/index.ts, api/{billing,payments}.api.ts, utils/money.ts, components/{layout,admin}/*, pages/*}`.
- Approved by owner: yes

### 2026-12-12 Real mail through Brevo
- What changed: Configured Brevo SMTP in `server/.env` and verified a real email delivery. Fixed the SMTP client so `MAIL FROM` uses the bare address and failed logins never print the password.
- Files touched: `server/src/services/smtp.ts`, `PROJECT.md`. Credentials live only in the ignored `server/.env`.
- Approved by owner: yes

### 2026-12-12 Cloudinary uploads verified
- What changed: Tested the signed Cloudinary upload with the owner's credentials. Upload, image URL and cleanup all worked.
- Files touched: none (credentials live only in the ignored `server/.env`), `PROJECT.md` note updated.
- Approved by owner: yes

### 2026-12-12 Own mail provider instead of Resend
- What changed: Removed Resend completely. Added our own mail provider: every email is saved in the `mail_messages` table and readable in a development inbox page, and a small built in SMTP client sends them when SMTP settings exist. Added `/dev/mail` and its API.
- Files touched: `server/src/{config.ts, app.ts, services/{email,smtp}.ts, routes/dev-mail.routes.ts}`, `server/sql/schema.sql`, `server/.env.example`, `client/src/{App.tsx, api/devMail.api.ts, pages/public/{DevMailPage,AdminLoginPage,VerifyEmailPage}.tsx}`.
- Approved by owner: yes

### 2026-12-12 Multi-workspace accounts
- What changed: Replaced one-workspace users with global accounts plus memberships. Added the account dashboard (profile photo, name, workspaces, plans, activity, password), a workspace switcher, an admin sidebar layout, a global login, and server endpoints to create or switch workspaces. Taker signup with an existing email now logs in and joins. Existing accounts and workspaces were migrated.
- Files touched: `server/sql/migration_multi_workspace.sql`, `server/src/{routes/{auth,team,results,email-auth}.routes.ts, middleware/requireAuth.ts, utils/validators.ts}`, `client/src/{App.tsx, types/index.ts, api/auth.api.ts, context/AuthContext.tsx, components/layout/*, pages/AccountDashboardPage.tsx, pages/public/*, utils/sessionHome.ts}`.
- Approved by owner: yes

### 2026-12-11 Phase 7: team, access codes and branding
- What changed: Added admin invitations with email links, acceptance, revocation and member removal (created data moves to the owner). Added owner-only branding (logo, colour, welcome message, contact email) applied to taker pages. Tests can now require an access code that the server checks before starting.
- Files touched: `server/src/{app.ts, routes/{team,workspace,attempts,tests,auth}.routes.ts, emails/invitation.ts, utils/validators.ts}`, `client/src/{App.tsx, types/index.ts, api/{auth,attempts,team}.api.ts, hooks/useWorkspaceBranding.ts, components/{layout,admin}/*, pages/*}`.
- Approved by owner: yes

### 2026-12-11 Phase 6: question power features
- What changed: Added short answer questions, negative marking, partial credit for multiple choice, random question pools, question images via signed Cloudinary uploads, a reusable question bank (copy in both directions, independent copies), and bulk CSV/XLSX import with a preview and row errors.
- Files touched: `server/src/{routes/{tests,attempts,questions,bank,import,uploads}.routes.ts, services/{grading,importParser}.ts, utils/validators.ts, config.ts, app.ts}`, `client/src/{App.tsx, types/index.ts, api/{bank,import,uploads}.api.ts, components/{admin,ui}/*, pages/admin/*}`.
- Approved by owner: yes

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
