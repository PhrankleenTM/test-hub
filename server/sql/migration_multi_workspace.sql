-- Multi workspace accounts: one login, many workspaces
BEGIN;

CREATE TABLE memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'test_taker')),
  candidate_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, workspace_id)
);

-- every current user becomes a membership
INSERT INTO memberships (user_id, workspace_id, role, candidate_id, created_at)
SELECT id, workspace_id, role, candidate_id, created_at FROM users;

-- merge accounts that share an email, keeping the oldest
CREATE TEMP TABLE duplicate_accounts AS
SELECT u.id AS duplicate_id, k.keeper_id
FROM users u
JOIN (
  SELECT DISTINCT ON (email) email, id AS keeper_id
  FROM users ORDER BY email, created_at, id
) k ON k.email = u.email
WHERE u.id <> k.keeper_id;

-- move every reference to the kept account
UPDATE tests t SET created_by = d.keeper_id FROM duplicate_accounts d WHERE t.created_by = d.duplicate_id;
UPDATE attempts a SET user_id = d.keeper_id FROM duplicate_accounts d WHERE a.user_id = d.duplicate_id;
UPDATE answers a SET graded_by = d.keeper_id FROM duplicate_accounts d WHERE a.graded_by = d.duplicate_id;
UPDATE invitations i SET invited_by = d.keeper_id FROM duplicate_accounts d WHERE i.invited_by = d.duplicate_id;
UPDATE payments p SET user_id = d.keeper_id FROM duplicate_accounts d WHERE p.user_id = d.duplicate_id;
UPDATE bank_questions b SET created_by = d.keeper_id FROM duplicate_accounts d WHERE b.created_by = d.duplicate_id;
UPDATE memberships m SET user_id = d.keeper_id FROM duplicate_accounts d WHERE m.user_id = d.duplicate_id;

DELETE FROM users u USING duplicate_accounts d WHERE u.id = d.duplicate_id;

-- the account is now global
ALTER TABLE users DROP CONSTRAINT users_workspace_id_fkey;
ALTER TABLE users DROP CONSTRAINT users_workspace_id_email_key;
ALTER TABLE users DROP COLUMN workspace_id;
ALTER TABLE users DROP COLUMN role;
ALTER TABLE users DROP COLUMN candidate_id;
ALTER TABLE users ADD CONSTRAINT users_email_key UNIQUE (email);
ALTER TABLE users ADD COLUMN avatar_url TEXT;

CREATE INDEX idx_memberships_workspace ON memberships(workspace_id);
CREATE INDEX idx_memberships_user ON memberships(user_id);

COMMIT;
