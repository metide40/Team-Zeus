-- EchoMap Jimma — Pin media, community confirmations, progress feedback, and status history
-- Migration: 20261225200006_create_pin_media_and_participation.sql
-- Dependencies:
--   - 20261225200001_create_trigger_functions.sql
--   - 20261225200002_create_users.sql
--   - 20261225200005_create_pins.sql
-- Runner contract: No BEGIN/COMMIT/ROLLBACK statements.

CREATE TABLE pin_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pin_id UUID NOT NULL,
  uploaded_by UUID NOT NULL,
  storage_provider TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  thumbnail_key TEXT NULL DEFAULT NULL,
  public_url TEXT NULL DEFAULT NULL,
  mime_type TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  size_bytes BIGINT NOT NULL,
  caption TEXT NULL DEFAULT NULL,
  exif_stripped BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_pin_photos_pin
    FOREIGN KEY (pin_id) REFERENCES pins (id) ON DELETE RESTRICT,
  CONSTRAINT fk_pin_photos_uploaded_by
    FOREIGN KEY (uploaded_by) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT uq_pin_photos_provider_key
    UNIQUE (storage_provider, storage_key),
  CONSTRAINT chk_pin_photos_storage_provider_nonempty CHECK (
    char_length(btrim(storage_provider)) > 0
  ),
  CONSTRAINT chk_pin_photos_storage_key_nonempty CHECK (
    char_length(btrim(storage_key)) > 0
  ),
  CONSTRAINT chk_pin_photos_thumbnail_key_nonblank CHECK (
    thumbnail_key IS NULL OR char_length(btrim(thumbnail_key)) > 0
  ),
  CONSTRAINT chk_pin_photos_public_url_nonblank CHECK (
    public_url IS NULL OR char_length(btrim(public_url)) > 0
  ),
  -- Allowed MIME type allowlist deferred to Q-11.
  CONSTRAINT chk_pin_photos_mime_type_nonempty CHECK (
    char_length(btrim(mime_type)) > 0
  ),
  CONSTRAINT chk_pin_photos_width_positive CHECK (width > 0),
  CONSTRAINT chk_pin_photos_height_positive CHECK (height > 0),
  CONSTRAINT chk_pin_photos_size_bytes_positive CHECK (size_bytes > 0),
  CONSTRAINT chk_pin_photos_sort_order_nonnegative CHECK (sort_order >= 0),
  CONSTRAINT chk_pin_photos_deleted_at_order CHECK (
    deleted_at IS NULL OR deleted_at >= created_at
  )
);

-- Public queries MUST join pins and require:
--   pp.exif_stripped = TRUE AND pp.deleted_at IS NULL AND p.visibility = 'PUBLIC'
CREATE INDEX idx_pin_photos_pin_active
  ON pin_photos (pin_id, sort_order, id ASC)
  WHERE deleted_at IS NULL AND exif_stripped = TRUE;

CREATE TABLE pin_confirmations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pin_id UUID NOT NULL,
  user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_pin_confirmations_pin
    FOREIGN KEY (pin_id) REFERENCES pins (id) ON DELETE RESTRICT,
  CONSTRAINT fk_pin_confirmations_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT uq_pin_confirmations_pin_user UNIQUE (pin_id, user_id)
);

CREATE INDEX idx_pin_confirmations_user
  ON pin_confirmations (user_id, created_at DESC);

CREATE TABLE pin_progress_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pin_id UUID NOT NULL,
  user_id UUID NOT NULL,
  feedback TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_pin_progress_feedback_pin
    FOREIGN KEY (pin_id) REFERENCES pins (id) ON DELETE RESTRICT,
  CONSTRAINT fk_pin_progress_feedback_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT uq_pin_progress_feedback_pin_user UNIQUE (pin_id, user_id),
  CONSTRAINT chk_pin_progress_feedback_value CHECK (
    feedback IN ('STILL_ACTIVE', 'APPEARS_RESOLVED')
  )
);

CREATE INDEX idx_pin_progress_feedback_pin_fb
  ON pin_progress_feedback (pin_id, feedback);

CREATE TRIGGER trg_pin_progress_feedback_set_updated_at
  BEFORE UPDATE ON pin_progress_feedback
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

CREATE TABLE pin_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pin_id UUID NOT NULL,
  actor_id UUID NULL DEFAULT NULL,
  old_status TEXT NULL DEFAULT NULL,
  new_status TEXT NOT NULL,
  source TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_pin_status_history_pin
    FOREIGN KEY (pin_id) REFERENCES pins (id) ON DELETE RESTRICT,
  CONSTRAINT fk_pin_status_history_actor
    FOREIGN KEY (actor_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT chk_pin_status_history_old_status_domain CHECK (
    old_status IS NULL
    OR old_status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED')
  ),
  CONSTRAINT chk_pin_status_history_new_status_domain CHECK (
    new_status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED')
  ),
  CONSTRAINT chk_pin_status_history_transition CHECK (
    (old_status IS NULL AND new_status = 'OPEN')
    OR (
      old_status IS NOT NULL
      AND old_status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED')
      AND old_status <> new_status
    )
  ),
  CONSTRAINT chk_pin_status_history_source CHECK (
    source IN ('MODERATOR', 'ADMIN', 'SYSTEM')
  ),
  CONSTRAINT chk_pin_status_history_actor CHECK (
    source = 'SYSTEM' OR actor_id IS NOT NULL
  ),
  CONSTRAINT chk_pin_status_history_reason_nonempty CHECK (
    char_length(btrim(reason)) > 0
  )
);

-- Guarantees at most one initial OPEN status-history row per pin.
CREATE UNIQUE INDEX uq_pin_status_history_initial
  ON pin_status_history (pin_id)
  WHERE old_status IS NULL;

CREATE INDEX idx_pin_status_history_pin_created
  ON pin_status_history (pin_id, created_at ASC, id ASC);

-- Defense-in-depth append-only triggers (must be paired with separate
-- migration/owner and runtime PostgreSQL roles per D-ROLES).
CREATE TRIGGER trg_pin_status_history_no_update_delete
  BEFORE UPDATE OR DELETE ON pin_status_history
  FOR EACH ROW
  EXECUTE FUNCTION prevent_append_only_mutation();

CREATE TRIGGER trg_pin_status_history_no_truncate
  BEFORE TRUNCATE ON pin_status_history
  FOR EACH STATEMENT
  EXECUTE FUNCTION prevent_append_only_mutation();
