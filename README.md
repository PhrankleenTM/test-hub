# TestHub

A web-based Computer-Based Test (CBT) platform. Test setters create workspaces, build tests and grade results. Test takers sign up under a workspace, take timed tests, and see their results.

The product name "TestHub" is a placeholder and lives in the page titles and UI text, easy to change.

## Prerequisites

- Node.js 20 or newer
- npm
- A Neon (PostgreSQL) database

## 1. Database setup

1. Create a project at https://console.neon.tech (or ask your agent to create one).
2. Copy the connection string from the Neon dashboard.
3. Open the Neon SQL Editor and run `server/sql/schema.sql` once.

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
```

Run it:

```bash
npm run dev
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

## Folder explanation

- `server/` is the Express API. It talks to Neon. The browser never talks to the database directly.
  - `src/config.ts` reads environment variables.
  - `src/db.ts` holds the database connection.
  - `src/app.ts` creates the Express app.
  - `src/index.ts` starts the server.
  - `sql/schema.sql` is the full database schema.
- `client/` is the React app built with Vite.
- `PROJECT.md` is the project log: status, decisions, next steps and change history.

## How the timer works

The test timer is not built yet. It will be explained here once the test-taking screen exists.
