// creates demo data, run with: npm run seed
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const existing = await pool.query("SELECT id FROM workspaces WHERE slug = 'demo-academy'");
  if (existing.rows[0]) {
    console.log('Demo workspace already exists, nothing to do.');
    return;
  }

  const passwordHash = await bcrypt.hash('password123', 10);

  const owner = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, email_verified)
     VALUES ('Demo Owner', 'owner@demo.test', $1, true) RETURNING id`,
    [passwordHash]
  );
  const workspace = await pool.query(
    "INSERT INTO workspaces (name, slug) VALUES ('Demo Academy', 'demo-academy') RETURNING id"
  );
  await pool.query(
    "INSERT INTO memberships (user_id, workspace_id, role) VALUES ($1, $2, 'owner')",
    [owner.rows[0].id, workspace.rows[0].id]
  );
  await pool.query(
    `INSERT INTO subscriptions (workspace_id, plan_code, billing_period, status, current_period_start, current_period_end)
     VALUES ($1, 'free', 'monthly', 'active', now(), now() + interval '30 days')`,
    [workspace.rows[0].id]
  );

  const taker = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, email_verified)
     VALUES ('Demo Taker', 'taker@demo.test', $1, true) RETURNING id`,
    [passwordHash]
  );
  await pool.query(
    "INSERT INTO memberships (user_id, workspace_id, role, candidate_id) VALUES ($1, $2, 'test_taker', 'DEMO-001')",
    [taker.rows[0].id, workspace.rows[0].id]
  );

  const test = await pool.query(
    `INSERT INTO tests (workspace_id, created_by, title, instructions, duration_minutes, status, pass_mark_percent)
     VALUES ($1, $2, 'Demo Test', 'Answer all questions.', 15, 'published', 50) RETURNING id`,
    [workspace.rows[0].id, owner.rows[0].id]
  );

  const choice = await pool.query(
    `INSERT INTO questions (test_id, type, question_text, marks, position)
     VALUES ($1, 'single_choice', 'What is 2 + 2?', 1, 1) RETURNING id`,
    [test.rows[0].id]
  );
  await pool.query(
    `INSERT INTO options (question_id, option_text, is_correct, position)
     VALUES ($1, '3', false, 1), ($1, '4', true, 2)`,
    [choice.rows[0].id]
  );
  await pool.query(
    `INSERT INTO questions (test_id, type, question_text, marks, position, model_answer)
     VALUES ($1, 'theory', 'Explain gravity in one sentence.', 5, 2, 'Mass attracts mass.')`,
    [test.rows[0].id]
  );

  console.log('Demo data created.');
  console.log('Owner login: owner@demo.test / password123');
  console.log('Taker login: taker@demo.test / password123');
  console.log('Workspace link: /w/demo-academy');
}

main()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
