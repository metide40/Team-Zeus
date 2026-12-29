-- EchoMap Jimma — Pin categories lookup table (DDL only; no seed rows)
-- Migration: 20261225200003_create_pin_categories.sql
-- Dependencies: 20261225200001_create_trigger_functions.sql
-- Note: Category taxonomy/seed rows remain deferred pending Q-12 validation.
-- Runner contract: No BEGIN/COMMIT/ROLLBACK statements.

CREATE TABLE pin_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pin_type TEXT NOT NULL,
  code TEXT NOT NULL,
  label_en TEXT NOT NULL,
  label_om TEXT NULL DEFAULT NULL,
  label_am TEXT NULL DEFAULT NULL,
  description TEXT NULL DEFAULT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_pin_categories_pin_type_code UNIQUE (pin_type, code),
  -- Supports composite FKs from pins(category_id, type) and
  -- heritage_contributions(proposed_category_id, heritage_pin_type).
  CONSTRAINT uq_pin_categories_id_pin_type UNIQUE (id, pin_type),
  CONSTRAINT chk_pin_categories_pin_type CHECK (
    pin_type IN ('PROBLEM', 'COMMUNITY_UPDATE', 'CULTURAL_PLACE')
  ),
  CONSTRAINT chk_pin_categories_code_nonempty CHECK (
    char_length(btrim(code)) > 0
  ),
  CONSTRAINT chk_pin_categories_label_en_nonempty CHECK (
    char_length(btrim(label_en)) > 0
  ),
  CONSTRAINT chk_pin_categories_label_om_nonblank CHECK (
    label_om IS NULL OR char_length(btrim(label_om)) > 0
  ),
  CONSTRAINT chk_pin_categories_label_am_nonblank CHECK (
    label_am IS NULL OR char_length(btrim(label_am)) > 0
  ),
  CONSTRAINT chk_pin_categories_sort_order_nonnegative CHECK (
    sort_order >= 0
  )
);

CREATE INDEX idx_pin_categories_type_active
  ON pin_categories (pin_type, is_active, sort_order);

CREATE TRIGGER trg_pin_categories_set_updated_at
  BEFORE UPDATE ON pin_categories
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();
