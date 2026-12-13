# TestHub

A web-based Computer-Based Test (CBT) platform. One account can belong to many workspaces. Test setters create workspaces, build tests and grade results. Test takers sign up under a workspace, take timed tests, and see their results.

The product name "TestHub" is a placeholder and lives in the page titles and UI text, easy to change.

What it can do: workspaces and teams, tests with five question types, images, question bank, bulk import, timed attempts with autosave, proctoring (browser checks and camera), grading, analytics, certificates, plans and payments, and self-hosted or SMTP email.

## Prerequisites

- Node.js 20 or newer
- npm
- A Neon (PostgreSQL) database

## 1. Database setup

1. Create a project at https://console.neon.tech (or ask your agent to create one).
2. Copy the connection string from the Neon dashboard.
3. Open the Neon SQL Editor and run `server/sql/schema.sql` once.
4. Then run `server/sql/migration_multi_workspace.sql` once (accounts can belong to many workspaces). Skip this only if the database is brand new and you already merged the migration into `schema.sql`.

## 2. Server setup

```bash
cd server
npm install
copy .env.example .env
```

Fill in `server/.env`:

```
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
JWT_SECRET=a-long-random-string
CLIENT_URL=http://localhost:5173
NODE_ENV=development
EMAIL_FROM="TestHub <no-reply@yourdomain.com>"
APP_URL=http://localhost:5173
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
PAYSTACK_SECRET_KEY=
PAYSTACK_PUBLIC_KEY=
PLATFORM_COMMISSION_PERCENT=5
PAYMENTS_ENABLED=false
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
SNAPSHOT_RETENTION_DAYS=90
ANTHROPIC_API_KEY=
AI_MARKING_MODEL=
```

Every email is saved and readable in the development inbox at http://localhost:5173/dev/mail. If `SMTP_HOST` is set, it is also sent through that mail server.

Paystack, Cloudinary and Anthropic are optional until you have keys. Without them checkout, image uploads and AI suggestions return a clear message. The Paystack webhook URL is `POST /api/webhooks/paystack`.

`PAYMENTS_ENABLED` is the demo switch. When it is `false`, every workspace has unlimited features and priced tests need no payment. Set it to `true` (and add the Paystack keys) when you want real payments. No code changes are needed.

Run it:

```bash
npm run dev
```

Optional demo data (owner and taker logins, one test):

```bash
npm run seed
```

Check it works at http://localhost:5000/api/health. You should see `{ "status": "ok" }`.

## 3. Client setup

```bash
cd client
npm install
copy .env.example .env
npm run dev
```

Open http://localhost:5173.

If you cloned the project fresh, copy the MediaPipe files once (the face model is committed, the wasm files are not):

```bash
cd client
npm run setup:mediapipe
```

## Folder explanation

- `server/` is the Express API. It talks to Neon. The browser never talks to the database directly.
  - `src/config.ts` reads environment variables.
  - `src/db.ts` holds the database connection.
  - `src/app.ts` creates the Express app.
  - `src/index.ts` starts the server.
  - `sql/schema.sql` is the full database schema.
- `client/` is the React app built with Vite.
- `PROJECT.md` is the project log: status, decisions, next steps and change history.
- `CHECKLIST.md` is the verification status of the PRD checklists.

## Installing as an app

The client has a web app manifest and a service worker that caches only static files, never API responses or test questions. In a production build (`npm run build` then `npm run preview`) you can install it from the browser menu on desktop or phone.

## Deployment

You need three pieces: the database (already on Neon), the API (Render) and the client (Vercel). Push the repo to GitHub first.

### Front end on Vercel

1. In Vercel, choose Add New, then Project, and import your GitHub repo.
2. Set Root Directory to `client`. Vercel detects Vite.
3. Add an environment variable `VITE_API_URL` with your Render API URL plus `/api`, for example `https://testhub-api.onrender.com/api`.
4. Deploy. `client/vercel.json` rewrites every route to `index.html`, so refreshing a page like `/admin/tests/...` works.
5. Note the Vercel URL, for example `https://testhub.vercel.app`.

### API on Render

1. In Render, choose New, then Web Service, and connect the same repo.
2. Settings:
   - Root Directory: `server`
   - Runtime: Node
   - Build Command: `npm install --include=dev && npm run build`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
3. Add environment variables:
   - `NODE_ENV=production`
   - `DATABASE_URL` (copy from Neon)
   - `JWT_SECRET` (a long random string)
   - `CLIENT_URL=https://your-app.vercel.app`
   - `APP_URL=https://your-app.vercel.app`
   - `EMAIL_FROM`, `SMTP_HOST`, `SMTP_PORT=587`, `SMTP_USER`, `SMTP_PASS`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - `PAYMENTS_ENABLED=false`
   - `SNAPSHOT_RETENTION_DAYS=90`
4. Create the service. Render gives you `https://testhub-api.onrender.com`.
5. Put that URL into `VITE_API_URL` on Vercel (with `/api`) and redeploy the client.

A `render.yaml` blueprint is included, so Render can also read the service settings from the repo.

Important notes:
- Use a paid always-on instance if you need the daily jobs and the webhook to run reliably. The free plan sleeps after inactivity and wakes on the next request.
- In production the client and API are on different domains, so the server uses `SameSite=None` cookies. Both sites must be HTTPS, which Vercel and Render provide.
- Set `CLIENT_URL` exactly to the Vercel URL, otherwise the browser blocks requests (CORS).
- The database stays on Neon. Nothing to move.
- Later, when payments return: set `PAYMENTS_ENABLED=true`, add the Paystack keys, and set the Paystack webhook to `https://your-api.onrender.com/api/webhooks/paystack`.

## How the timer works

When a taker starts a test, the server creates an attempt and sets `expires_at = now + duration` using the server clock. The browser shows a countdown, but the server is the final authority: every autosave response returns `secondsLeft`, and the browser re-syncs to that value. When the countdown reaches zero the app submits automatically. Answers sent after `expires_at` plus a 10 second grace are rejected, and the attempt is auto-submitted with whatever was already saved. Changing the computer clock does not change the server deadline.
