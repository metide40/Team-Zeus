-- EchoMap Jimma — Shared trigger functions
-- Migration: 20261225200001_create_trigger_functions.sql
-- Dependencies: PostgreSQL 18 (no extensions required)
-- Runner contract: No BEGIN/COMMIT/ROLLBACK statements (wrapped by migration-runner.ts).

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Defense-in-depth trigger for append-only tables (pin_status_history, audit_logs).
-- NOTE: Triggers alone do NOT stop a table owner or superuser from disabling or
-- dropping them. Enforceable append-only protection requires separate
-- migration/owner and runtime PostgreSQL roles (see D-ROLES).
CREATE OR REPLACE FUNCTION prevent_append_only_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Table "%" is append-only; % operations are prohibited.',
    TG_TABLE_NAME,
    TG_OP
    USING ERRCODE = '55000';
END;
$$;
