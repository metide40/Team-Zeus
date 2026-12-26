-- EchoMap Jimma — Users table
-- Migration: 20261225200002_create_users.sql
-- Dependencies: 20261225200001_create_trigger_functions.sql
-- Decoupling: Independent of open auth/session decision Q-03 (password_hash is
-- an opaque TEXT value; email_verified_at is a nullable hook for Q-04).
-- Runner contract: No BEGIN/COMMIT/ROLLBACK statements.

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'RESIDENT',
  account_status TEXT NOT NULL DEFAULT 'ACTIVE',
  preferred_language TEXT NOT NULL DEFAULT 'en',
  email_verified_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- DB guarantees: non-empty, LOWER() lowercase, no POSIX [[:space:]]
  -- whitespace, and unique. Broader trimming, Unicode whitespace, and
  -- control-character rejection remain service-layer responsibilities (Sec 4.5).
  -- Max email length tracked under open decision D-LEN.
  CONSTRAINT uq_users_email UNIQUE (email),
  CONSTRAINT chk_users_email_canonical CHECK (
    char_length(email) > 0
    AND email = LOWER(email)
    AND email !~ '[[:space:]]'
  ),
  CONSTRAINT chk_users_password_hash_nonempty CHECK (
    char_length(btrim(password_hash)) > 0
  ),
  -- display_name length limits deferred pending open decision D-LEN.
  CONSTRAINT chk_users_role CHECK (
    role IN ('RESIDENT', 'MODERATOR', 'ADMIN')
  ),
  CONSTRAINT chk_users_account_status CHECK (
    account_status IN ('ACTIVE', 'SUSPENDED', 'DEACTIVATED')
  )
  -- preferred_language allowed values deferred pending open decision Q-12.
);

CREATE INDEX idx_users_role_status
  ON users (role, account_status);

CREATE TRIGGER trg_users_set_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
