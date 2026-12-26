-- EchoMap Jimma — Core pins table
-- Migration: 20261225200005_create_pins.sql
-- Dependencies:
--   - Prerequisite: PostGIS 3.7 pre-enabled externally (D-POSTGIS; do NOT run CREATE EXTENSION here).
--   - 20261225200001_create_trigger_functions.sql
--   - 20261225200002_create_users.sql
--   - 20261225200003_create_pin_categories.sql
-- Transactional invariant: Pin creation and its initial OPEN pin_status_history
-- row must execute in one database transaction (confirm non-PROBLEM applicability in D-STAT).
-- Runner contract: No BEGIN/COMMIT/ROLLBACK statements.

CREATE TABLE pins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL,
  type TEXT NOT NULL,
  category_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  location geometry(Point, 4326) NOT NULL,
  neighborhood TEXT NULL DEFAULT NULL,
  community_verification_state TEXT NOT NULL DEFAULT 'UNCONFIRMED',
  administrative_status TEXT NOT NULL DEFAULT 'OPEN',
  visibility TEXT NOT NULL DEFAULT 'PUBLIC',
  -- duplicate_of_pin_id / duplicate workflow deferred pending open decision D-DUP.
  expires_at TIMESTAMPTZ NULL DEFAULT NULL,
  source_attribution TEXT NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Enables composite FKs from heritage_contributions enforcing CULTURAL_PLACE targets.
  CONSTRAINT uq_pins_id_type UNIQUE (id, type),
  CONSTRAINT fk_pins_author
    FOREIGN KEY (author_id) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_pins_category_type
    FOREIGN KEY (category_id, type) REFERENCES pin_categories (id, pin_type) ON DELETE RESTRICT,
  CONSTRAINT chk_pins_type CHECK (
    type IN ('PROBLEM', 'COMMUNITY_UPDATE', 'CULTURAL_PLACE')
  ),
  -- title and description length limits deferred pending open decision D-LEN.
  -- geometry(Point, 4326) enforces 2D POINT with SRID 4326;
  -- BETWEEN evaluates false for NaN and +/-Infinity.
  CONSTRAINT chk_pins_location_valid CHECK (
    ST_SRID(location) = 4326
    AND NOT ST_IsEmpty(location)
    AND ST_X(location) BETWEEN -180 AND 180
    AND ST_Y(location) BETWEEN -90 AND 90
  ),
  CONSTRAINT chk_pins_neighborhood_nonblank CHECK (
    neighborhood IS NULL OR char_length(btrim(neighborhood)) > 0
  ),
  CONSTRAINT chk_pins_community_verification_state CHECK (
    community_verification_state IN ('UNCONFIRMED', 'COMMUNITY_CONFIRMED')
  ),
  CONSTRAINT chk_pins_administrative_status CHECK (
    administrative_status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED')
  ),
  CONSTRAINT chk_pins_visibility CHECK (
    visibility IN ('PUBLIC', 'HIDDEN', 'REMOVED')
  ),
  CONSTRAINT chk_pins_expires_at_update_only CHECK (
    expires_at IS NULL OR type = 'COMMUNITY_UPDATE'
  )
);

CREATE INDEX idx_pins_location_public_gist
  ON pins USING GIST (location)
  WHERE visibility = 'PUBLIC';

CREATE INDEX idx_pins_public_recent
  ON pins (created_at DESC, id DESC)
  WHERE visibility = 'PUBLIC';

CREATE INDEX idx_pins_public_type_created
  ON pins (type, created_at DESC, id DESC)
  WHERE visibility = 'PUBLIC';

CREATE INDEX idx_pins_public_list
  ON pins (type, administrative_status, created_at DESC, id DESC)
  WHERE visibility = 'PUBLIC';

CREATE INDEX idx_pins_public_category
  ON pins (category_id, created_at DESC, id DESC)
  WHERE visibility = 'PUBLIC';

CREATE INDEX idx_pins_public_verification
  ON pins (community_verification_state, created_at DESC, id DESC)
  WHERE visibility = 'PUBLIC';

CREATE INDEX idx_pins_neighborhood_lower
  ON pins (LOWER(neighborhood))
  WHERE visibility = 'PUBLIC' AND neighborhood IS NOT NULL;

CREATE INDEX idx_pins_author_created
  ON pins (author_id, created_at DESC);

CREATE INDEX idx_pins_updates_expires
  ON pins (expires_at)
  WHERE type = 'COMMUNITY_UPDATE' AND visibility = 'PUBLIC' AND expires_at IS NOT NULL;

CREATE TRIGGER trg_pins_set_updated_at
  BEFORE UPDATE ON pins
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
