-- EchoMap Jimma — Moderation flags and platform audit logs
-- Migration: 20261225200007_create_moderation_and_audit.sql
-- Dependencies:
--   - 20261225200001_create_trigger_functions.sql
--   - 20261225200002_create_users.sql
--   - 20261225200005_create_pins.sql
-- Runner contract: No BEGIN/COMMIT/ROLLBACK statements.

CREATE TABLE flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pin_id UUID NOT NULL,
  reporter_id UUID NOT NULL,
  reason TEXT NOT NULL,
  details TEXT NULL DEFAULT NULL,
  duplicate_candidate_pin_id UUID NULL DEFAULT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN',
  reviewed_by UUID NULL DEFAULT NULL,
  reviewed_at TIMESTAMPTZ NULL DEFAULT NULL,
  resolution_note TEXT NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_flags_pin
    FOREIGN KEY (pin_id) REFERENCES pins (id) ON DELETE RESTRICT,
  CONSTRAINT fk_flags_reporter
    FOREIGN KEY (reporter_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_flags_duplicate_candidate
    FOREIGN KEY (duplicate_candidate_pin_id) REFERENCES pins (id) ON DELETE SET NULL,
  CONSTRAINT fk_flags_reviewed_by
    FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE RESTRICT,
  -- Provisional proposed reason values; confirm final taxonomy under Q-15.
  CONSTRAINT chk_flags_reason CHECK (
    reason IN (
      'DUPLICATE',
      'MISINFORMATION',
      'SPAM',
      'HARASSMENT',
      'PRIVACY_CONCERN',
      'UNSAFE_CONTENT',
      'OFF_TOPIC',
      'OTHER'
    )
  ),
  CONSTRAINT chk_flags_details_nonblank CHECK (
    details IS NULL OR char_length(btrim(details)) > 0
  ),
  CONSTRAINT chk_flags_no_self_duplicate_candidate CHECK (
    duplicate_candidate_pin_id IS NULL OR duplicate_candidate_pin_id <> pin_id
  ),
  CONSTRAINT chk_flags_status CHECK (
    status IN ('OPEN', 'UNDER_REVIEW', 'DISMISSED', 'ACTIONED')
  ),
  CONSTRAINT chk_flags_review_lifecycle CHECK (
    (status = 'OPEN' AND reviewed_by IS NULL AND reviewed_at IS NULL)
    OR status = 'UNDER_REVIEW'
    OR (
      status IN ('DISMISSED', 'ACTIONED')
      AND reviewed_by IS NOT NULL
      AND reviewed_at IS NOT NULL
    )
  ),
  CONSTRAINT chk_flags_reviewed_at_order CHECK (
    reviewed_at IS NULL OR reviewed_at >= created_at
  )
);

CREATE UNIQUE INDEX uq_flags_active_pin_reporter
  ON flags (pin_id, reporter_id)
  WHERE status IN ('OPEN', 'UNDER_REVIEW');

CREATE INDEX idx_flags_queue
  ON flags (status, created_at ASC, id ASC)
  WHERE status IN ('OPEN', 'UNDER_REVIEW');

CREATE INDEX idx_flags_pin
  ON flags (pin_id, created_at DESC);

CREATE TRIGGER trg_flags_set_updated_at
  BEFORE UPDATE ON flags
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID NULL DEFAULT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID NULL DEFAULT NULL,
  before_data JSONB NULL DEFAULT NULL,
  after_data JSONB NULL DEFAULT NULL,
  reason TEXT NULL DEFAULT NULL,
  request_id TEXT NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_audit_logs_actor
    FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT chk_audit_logs_actor_role CHECK (
    actor_role IN ('RESIDENT', 'MODERATOR', 'ADMIN', 'SYSTEM')
  ),
  CONSTRAINT chk_audit_logs_actor_role_pairing CHECK (
    (actor_id IS NULL AND actor_role = 'SYSTEM')
    OR (
      actor_id IS NOT NULL
      AND actor_role IN ('RESIDENT', 'MODERATOR', 'ADMIN')
    )
  ),
  CONSTRAINT chk_audit_logs_action_nonempty CHECK (
    char_length(btrim(action)) > 0
  ),
  CONSTRAINT chk_audit_logs_entity_type_nonempty CHECK (
    char_length(btrim(entity_type)) > 0
  ),
  CONSTRAINT chk_audit_logs_before_data_object CHECK (
    before_data IS NULL OR jsonb_typeof(before_data) = 'object'
  ),
  CONSTRAINT chk_audit_logs_after_data_object CHECK (
    after_data IS NULL OR jsonb_typeof(after_data) = 'object'
  )
);

CREATE INDEX idx_audit_logs_created
  ON audit_logs (created_at DESC, id DESC);

CREATE INDEX idx_audit_logs_entity
  ON audit_logs (entity_type, entity_id, created_at DESC, id DESC);

CREATE INDEX idx_audit_logs_actor
  ON audit_logs (actor_id, created_at DESC, id DESC)
  WHERE actor_id IS NOT NULL;

-- Defense-in-depth append-only triggers (must be paired with separate
-- migration/owner and runtime PostgreSQL roles per D-ROLES).
CREATE TRIGGER trg_audit_logs_no_update_delete
  BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION prevent_append_only_mutation();

CREATE TRIGGER trg_audit_logs_no_truncate
  BEFORE TRUNCATE ON audit_logs
  FOR EACH STATEMENT
  EXECUTE FUNCTION prevent_append_only_mutation();
