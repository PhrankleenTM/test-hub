# TestHub (working name)

> Read this file first. It describes the whole project and where work stopped.

## 1. Overview

TestHub is a web-based Computer-Based Test (CBT) SaaS. A Test Setter (admin) signs up and gets a private workspace where they build and publish tests (objective and theory questions), and grade results. A Test Taker signs up under one workspace link, takes timed tests, and views results. Each workspace is isolated: one workspace can never see another's data.

Source brief: `CBT-SaaS-MVP-PRD.md` (full scope, phased build plan) and `AGENT-CONFIG.md` (working rules).

## 2. Current Status

- Stage: Building
- Last updated: 2026-12-09
- Last completed step: Phase 0 setup. Monorepo, dependencies, Neon database with the full schema, and a working `/api/health` route.
- Currently working on: nothing, waiting for approval to start Phase 1

## 3. Next Steps

1. Approve Phase 1: auth and workspaces.
2. Build admin signup, login, logout, `me`, workspace lookup, taker signup, plus the matching pages and `AuthContext` / `ProtectedRoute`.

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
      app.ts            <- Express app, middleware, /api/health
      index.ts          <- starts the server
      middleware/       <- empty for now
      routes/           <- empty for now
      services/         <- empty for now
      utils/            <- empty for now
  client/               <- React app (Vite)
    .env.example
    vite.config.ts      <- React and Tailwind plugins
    src/
      main.tsx
      App.tsx           <- placeholder landing shell
      index.css         <- Tailwind import and primary colour
```

## 6. Features

Full list lives in the PRD (Sections 6 and 13A). Nothing built yet.

| Feature | Status | Where it lives |
|---------|--------|----------------|
| All features | Not started | To be built phase by phase |

## 7. Database

The full schema is applied to a new Neon project (`TestHub`, project id `lively-unit-97748094`, database `testhub`, region aws-us-east-2). The SQL lives in `server/sql/schema.sql`.

Tables: workspaces, users, tests, questions, options, attempts, answers, email_tokens, invitations, plans, subscriptions, payments, bank_questions, bank_options, proctor_events, proctor_snapshots, certificates. The three plans (free, pro, business) are seeded.

## 8. API / Routes

| Method | Path | Status | Purpose |
|--------|------|--------|---------|
| GET | `/api/health` | Done | Checks the server and database (`SELECT 1`) |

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

## 12. Open Questions

1. Product name: keep "TestHub" for now? (PRD says it is a placeholder.)

## 13. Known Issues

None yet.

## 14. Change Log

### 2026-12-09 Phase 0: project setup
- What changed: Initialised git, created the server and client, installed dependencies, created a Neon project, applied the full schema, added `/api/health`, added README and gitignore.
- Files touched: `README.md`, `.gitignore`, `server/package.json`, `server/tsconfig.json`, `server/.env.example`, `server/sql/schema.sql`, `server/src/config.ts`, `server/src/db.ts`, `server/src/app.ts`, `server/src/index.ts`, `client/*` (Vite scaffold, Tailwind, router and query packages).
- Approved by owner: yes

### 2026-12-09 Project started
- What changed: Created `PROJECT.md` after reading the PRD and agent rules.
- Files touched: `PROJECT.md`
- Approved by owner: yes (allowed by Rule 3)
