-- EchoMap Jimma — Service area boundaries (DDL only; ships empty)
-- Migration: 20261225200004_create_service_area_boundaries.sql
-- Dependencies:
--   - Prerequisite: PostGIS 3.7 pre-enabled externally (D-POSTGIS; do NOT run CREATE EXTENSION here).
--   - 20261225200002_create_users.sql
-- Note: Ships empty until an authoritative Jimma City polygon is approved (Q-01).
-- Runner contract: No BEGIN/COMMIT/ROLLBACK statements.

CREATE TABLE service_area_boundaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  boundary_type TEXT NOT NULL,
  geom geometry(MultiPolygon, 4326) NOT NULL,
  source_name TEXT NOT NULL,
  source_attribution TEXT NULL DEFAULT NULL,
  version_label TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  validated_by UUID NULL DEFAULT NULL,
  validated_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT fk_service_area_boundaries_validated_by
    FOREIGN KEY (validated_by) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT uq_service_area_boundaries_version
    UNIQUE (boundary_type, name, version_label),
  CONSTRAINT chk_service_area_boundaries_name_nonempty CHECK (
    char_length(btrim(name)) > 0
  ),
  CONSTRAINT chk_service_area_boundaries_type CHECK (
    boundary_type IN ('SERVICE_AREA', 'PILOT_ZONE', 'NEIGHBORHOOD')
  ),
  CONSTRAINT chk_service_area_boundaries_geom_valid CHECK (
    ST_SRID(geom) = 4326
    AND NOT ST_IsEmpty(geom)
    AND ST_IsValid(geom)
  ),
  CONSTRAINT chk_service_area_boundaries_source_name_nonempty CHECK (
    char_length(btrim(source_name)) > 0
  ),
  CONSTRAINT chk_service_area_boundaries_version_label_nonempty CHECK (
    char_length(btrim(version_label)) > 0
  ),
  CONSTRAINT chk_service_area_boundaries_validation_pairing CHECK (
    (validated_by IS NULL) = (validated_at IS NULL)
  ),
  CONSTRAINT chk_service_area_boundaries_active_validated CHECK (
    NOT is_active OR (validated_by IS NOT NULL AND validated_at IS NOT NULL)
  )
);

CREATE UNIQUE INDEX uq_active_service_area_boundary
  ON service_area_boundaries (boundary_type)
  WHERE boundary_type = 'SERVICE_AREA' AND is_active = TRUE;

CREATE INDEX idx_service_area_geom_gist
  ON service_area_boundaries USING GIST (geom)
  WHERE is_active = TRUE;
