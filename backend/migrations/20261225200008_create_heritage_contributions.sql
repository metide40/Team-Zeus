-- EchoMap Jimma — Heritage contributions (P1 schema)
-- Migration: 20261225200008_create_heritage_contributions.sql
-- Dependencies:
--   - Prerequisite: PostGIS 3.7 pre-enabled externally (D-POSTGIS; do NOT run CREATE EXTENSION here).
--   - 20261225200001_create_trigger_functions.sql
--   - 20261225200002_create_users.sql
--   - 20261225200003_create_pin_categories.sql
--   - 20261225200005_create_pins.sql
-- Runner contract: No BEGIN/COMMIT/ROLLBACK statements.

CREATE TABLE heritage_contributions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Constant discriminator enforcing CULTURAL_PLACE compatibility via
  -- composite FKs on pin_id, proposed_category_id, and resulting_pin_id.
  heritage_pin_type TEXT NOT NULL DEFAULT 'CULTURAL_PLACE',
  pin_id UUID NULL DEFAULT NULL,
  submitted_by UUID NOT NULL,
  contribution_type TEXT NOT NULL,
  proposed_title TEXT NULL DEFAULT NULL,
  proposed_description TEXT NULL DEFAULT NULL,
  proposed_category_id UUID NULL DEFAULT NULL,
  proposed_location geometry(Point, 4326) NULL DEFAULT NULL,
  proposed_neighborhood TEXT NULL DEFAULT NULL,
  source_attribution TEXT NULL DEFAULT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  reviewed_by UUID NULL DEFAULT NULL,
  reviewed_at TIMESTAMPTZ NULL DEFAULT NULL,
  review_note TEXT NULL DEFAULT NULL,
  resulting_pin_id UUID NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT chk_heritage_contrib_pin_type CHECK (
    heritage_pin_type = 'CULTURAL_PLACE'
  ),
  -- Composite FKs (PostgreSQL default MATCH SIMPLE): skipped when the nullable
  -- UUID column is NULL, strictly enforced as CULTURAL_PLACE whenever non-null.
  CONSTRAINT fk_heritage_contrib_target_pin
    FOREIGN KEY (pin_id, heritage_pin_type)
    REFERENCES pins (id, type) ON DELETE RESTRICT,
  CONSTRAINT fk_heritage_contrib_submitted_by
    FOREIGN KEY (submitted_by) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_heritage_contrib_proposed_category
    FOREIGN KEY (proposed_category_id, heritage_pin_type)
    REFERENCES pin_categories (id, pin_type) ON DELETE RESTRICT,
  CONSTRAINT fk_heritage_contrib_reviewed_by
    FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE RESTRICT,
  -- PostgreSQL 15+ column-list ON DELETE SET NULL preserves NOT NULL heritage_pin_type.
  -- Note: hard-deleting a pin referenced by an APPROVED NEW_PLACE row is still
  -- prevented by chk_heritage_contrib_resulting_pin (pins use soft removal).
  CONSTRAINT fk_heritage_contrib_resulting_pin
    FOREIGN KEY (resulting_pin_id, heritage_pin_type)
    REFERENCES pins (id, type) ON DELETE SET NULL (resulting_pin_id),
  CONSTRAINT chk_heritage_contrib_type CHECK (
    contribution_type IN ('NEW_PLACE', 'CORRECTION', 'ADDITION')
  ),
  CONSTRAINT chk_heritage_contrib_type_requirements CHECK (
    (
      contribution_type = 'NEW_PLACE'
      AND pin_id IS NULL
      AND proposed_title IS NOT NULL AND char_length(btrim(proposed_title)) > 0
      AND proposed_description IS NOT NULL AND char_length(btrim(proposed_description)) > 0
      AND proposed_location IS NOT NULL
      AND proposed_category_id IS NOT NULL
    )
    OR (
      contribution_type IN ('CORRECTION', 'ADDITION')
      AND pin_id IS NOT NULL
    )
  ),
  CONSTRAINT chk_heritage_contrib_proposed_location_valid CHECK (
    proposed_location IS NULL
    OR (
      ST_SRID(proposed_location) = 4326
      AND NOT ST_IsEmpty(proposed_location)
      AND ST_X(proposed_location) BETWEEN -180 AND 180
      AND ST_Y(proposed_location) BETWEEN -90 AND 90
    )
  ),
  CONSTRAINT chk_heritage_contrib_proposed_neighborhood_nonblank CHECK (
    proposed_neighborhood IS NULL OR char_length(btrim(proposed_neighborhood)) > 0
  ),
  CONSTRAINT chk_heritage_contrib_status CHECK (
    status IN ('PENDING', 'APPROVED', 'REJECTED')
  ),
  CONSTRAINT chk_heritage_contrib_review_completeness CHECK (
    (status = 'PENDING' AND reviewed_by IS NULL AND reviewed_at IS NULL)
    OR (
      status IN ('APPROVED', 'REJECTED')
      AND reviewed_by IS NOT NULL
      AND reviewed_at IS NOT NULL
    )
  ),
  CONSTRAINT chk_heritage_contrib_reviewed_at_order CHECK (
    reviewed_at IS NULL OR reviewed_at >= created_at
  ),
  -- Bidirectional resulting_pin_id invariant:
  --   NEW_PLACE + APPROVED  -> NOT NULL
  --   NEW_PLACE + PENDING   -> NULL
  --   NEW_PLACE + REJECTED  -> NULL
  --   CORRECTION + any      -> NULL
  --   ADDITION + any        -> NULL
  CONSTRAINT chk_heritage_contrib_resulting_pin CHECK (
    (contribution_type = 'NEW_PLACE' AND status = 'APPROVED' AND resulting_pin_id IS NOT NULL)
    OR (
      (contribution_type <> 'NEW_PLACE' OR status <> 'APPROVED')
      AND resulting_pin_id IS NULL
    )
  )
);

CREATE INDEX idx_heritage_contrib_status
  ON heritage_contributions (status, created_at ASC, id ASC);

CREATE INDEX idx_heritage_contrib_pin
  ON heritage_contributions (pin_id)
  WHERE pin_id IS NOT NULL;

CREATE TRIGGER trg_heritage_contributions_set_updated_at
  BEFORE UPDATE ON heritage_contributions
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
