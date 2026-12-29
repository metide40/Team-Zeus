# EchoMap Jimma — Database Implementation Report (Task 4)

| Field | Value |
| --- | --- |
| Document | `ducs/DATABASE_IMPLEMENTATION_REPORT.md` |
| Project | EchoMap Jimma (`metide40/Team-Zeus`) |
| Task | Task 4 — Application Database Implementation & Validation |
| Branch | `feat/backend-database-foundation` |
| Author | Chara Tolosa (Lucky) — Backend Lead |
| Approved Design | `ducs/DATABASE_SCHEMA_DESIGN.md` (Task 3) |
| Migration Runner | `backend/src/database/migration-runner.ts` (Task 2 — unmodified) |
| Status | **LOCAL DEV APPLIED (8 migrations / 11 tables verified on local PostgreSQL 18 + PostGIS 3.7.0) — staging/production NOT yet deployed; additive Phase 2 migrations pending** |

> **Verification update:** During original Task 4 authoring, no PostgreSQL connection was made. Subsequently, the user applied and verified all 8 migrations on **local development** PostgreSQL 18 + PostGIS 3.7.0 (zero pending, modified, or missing migrations). **Staging and production databases have NOT been migrated.** No live behavioral tests have been added or invented.

---

## 1. Phase A — Implementation Readiness and Blocker Analysis

Every unresolved decision from `ducs/DATABASE_SCHEMA_DESIGN.md` Section 13 was evaluated before creating SQL migrations:

| Decision | Classification | Impact & Task 4 Action |
| --- | --- | --- |
| **`Q-03`** (Auth / session strategy) | **BLOCKING** *(for `auth_sessions` only)* / **NON-BLOCKING** *(for `users` and core tables)* | Blocks `create_auth_sessions.sql` because cookie sessions vs access JWT + opaque refresh tokens affect `replaced_by_session_id`, potential `token_family_id`/`revoked_reason`, and `/auth/refresh` semantics. Does **not** block `create_users.sql` (`password_hash` is opaque `TEXT`) or Steps 3–9. **Action:** Deferred `create_auth_sessions.sql`. |
| **`Q-13`** (Notification priority & taxonomy) | **CONDITIONAL / BLOCKING** *(for `notifications`)* | P0 vs P1 priority, exact `type` event codes, and `payload` shapes remain open; zero core tables reference `notifications`. **Action:** Deferred `create_notifications.sql`. |
| **`D-ROLES`** (Separate migration/owner vs runtime roles) | **CONDITIONAL** *(blocks runtime grants & deployment, not DDL files)* | Does not block writing tables or `prevent_append_only_mutation()` triggers. **Blocks** creating roles, applying least-privilege `GRANT`/`REVOKE` (required to make append-only protection truly enforceable), and configuring separate migration vs runtime `DATABASE_URL` credentials in `env.ts`/deployment. **Action:** No `CREATE ROLE`/`GRANT`/`REVOKE` inside migrations; provisioning plan documented in Section 5. |
| **`D-POSTGIS`** (PostGIS 3.7 provisioning) | **CONDITIONAL** *(blocks live execution of PostGIS migrations)* | Per `backend/migrations/README.md`, migrations must not run `CREATE EXTENSION postgis`. DDL for `service_area_boundaries`, `pins`, and `heritage_contributions` is fully specified and validated statically, **but cannot execute against PostgreSQL until PostGIS 3.7 is pre-enabled externally**. **Action:** Implemented DDL without `CREATE EXTENSION`; documented provisioning/verification commands in Section 5. |
| **`Q-01`** (Jimma boundary polygon & geofencing) | **NON-BLOCKING** *(for empty DDL)* / **BLOCKING** *(for boundary seeding & strict geofencing)* | `service_area_boundaries` ships empty with zero fabricated polygons. Active boundary seeding and fail-closed/dev-bypass policy wait for `Q-01`. |
| **`Q-02`** (Pilot neighborhoods / kebeles) | **NON-BLOCKING** | `pins.neighborhood` and `heritage_contributions.proposed_neighborhood` are nullable `TEXT`. |
| **`Q-04`** (Email verification & password reset) | **NON-BLOCKING** | `users.email_verified_at` is a nullable hook; separate verification/reset token tables remain excluded until `Q-04` is decided. |
| **`Q-06`** (Community confirmation quorum) | **NON-BLOCKING** | Never embedded in SQL (proposed `3` is unapproved). Enforced via env config in backend services. |
| **`Q-08`** (Moderator vs Admin permissions & audit scope) | **NON-BLOCKING** | RBAC is enforced in the API layer; `audit_logs.actor_role` and `pin_status_history.source` support `MODERATOR`, `ADMIN`, and `SYSTEM`. |
| **`Q-11`** (Media storage provider & upload flow) | **NON-BLOCKING** | `pin_photos.storage_provider` is unconstrained non-empty `TEXT`, `public_url` is nullable, and no MIME allowlist is hardcoded. Public exposure requires `exif_stripped = TRUE AND deleted_at IS NULL AND p.visibility = 'PUBLIC'`. |
| **`Q-12`** (Categories, category i18n, and language policy) | **NON-BLOCKING** *(for DDL)* / **BLOCKING** *(for category seed rows)* | Multilingual support is an adopted **product requirement** with English (`en`), Afaan Oromo (`om`), and Amharic (`am`) as the initial planned application languages (additional languages may be considered later). `pin_categories` DDL ships with zero seed rows pending taxonomy validation (`label_om`/`label_am` are nullable). In the current database implementation, `users.preferred_language` is `TEXT NOT NULL DEFAULT 'en'` with **no** database-level language allowlist `CHECK` constraint. |
| **`Q-14`** (Data retention, deletion & anonymization) | **NON-BLOCKING** *(for DDL)* | All accountability FKs use `ON DELETE RESTRICT`; anonymization/purge procedures remain documented for DBA/maintenance runbooks. |
| **`Q-15`** (Flag reasons & appeals) | **PROVISIONALLY APPROVED** *(for the 8 flag reasons)* / **NON-BLOCKING** | The eight flag reasons in `chk_flags_reason` (`DUPLICATE`, `MISINFORMATION`, `SPAM`, `HARASSMENT`, `PRIVACY_CONCERN`, `UNSAFE_CONTENT`, `OFF_TOPIC`, `OTHER`) are **provisionally approved** and implemented in Migration 7. No `appeals` table is included in the MVP schema. |
| **`Q-16`** (Heritage attribution & curation policy) | **NON-BLOCKING** | `source_attribution` is nullable `TEXT`; trusted-role workflow rules belong in services. |
| **`D-STAT`** (Status applicability & transition graph) | **NON-BLOCKING** *(for DDL)* | No hardcoded status-transition state machine in SQL; all pins share the approved status domain. Confirm non-`PROBLEM` initial `OPEN` history rows before service implementation. |
| **`D-HIST-INIT`** (Initial `pin_status_history` conventions) | **NON-BLOCKING** *(for DDL)* | `chk_pin_status_history_actor` allows `source = 'SYSTEM'` with `actor_id = NULL` or non-null, and no specific `reason` text is hardcoded in SQL. |
| **`D-DUP`** (Pin-level duplicate radius, time window & workflow) | **DEFERRED** *(not implemented on `pins`)* | No `25m` threshold is hardcoded in SQL. The previously proposed `pins.duplicate_of_pin_id` column, self-FK (`fk_pins_duplicate_of`), self-loop CHECK (`chk_pins_no_self_duplicate`), and index (`idx_pins_duplicate_of`) were **removed** from Migration 5 and remain deferred. Separately, `flags.duplicate_candidate_pin_id` (with `fk_flags_duplicate_candidate` and `chk_flags_no_self_duplicate_candidate`) **remains implemented** in Migration 7. |
| **`D-LEN`** (Field length limits) | **DEFERRED** *(no DB length CHECKs implemented)* | Previously proposed database length CHECK constraints for `users.display_name`, `pins.title`, and `pins.description` were **removed** from Migrations 2 and 5. All three columns remain required `TEXT NOT NULL` (with no DB length bounds or max length on `email`). Application/service-layer validation limits remain to be finalized under `D-LEN`. |

---

## 2. Phase B — Migration Sequence and Dependencies

### 2.1 Implemented migrations (`backend/migrations/`)

| Step | Filename | Tables / Objects Created | Dependencies | Requires PostGIS |
| --- | --- | --- | --- | --- |
| 1 | `20261225200001_create_trigger_functions.sql` | `set_updated_at()`, `prevent_append_only_mutation()` | PostgreSQL 18 | No |
| 2 | `20261225200002_create_users.sql` | `users` | Step 1 *(independent of `Q-03`)* | No |
| 3 | `20261225200003_create_pin_categories.sql` | `pin_categories` *(DDL only; empty)* | Step 1 | No |
| 4 | `20261225200004_create_service_area_boundaries.sql` | `service_area_boundaries` *(DDL only; empty)* | `D-POSTGIS`, Step 2 (`users`) | **Yes** |
| 5 | `20261225200005_create_pins.sql` | `pins` | `D-POSTGIS`, Steps 1, 2 (`users`), 3 (`pin_categories`) | **Yes** |
| 6 | `20261225200006_create_pin_media_and_participation.sql` | `pin_photos`, `pin_confirmations`, `pin_progress_feedback`, `pin_status_history` | Steps 1, 2 (`users`), 5 (`pins`) | No *(references `pins`)* |
| 7 | `20261225200007_create_moderation_and_audit.sql` | `flags`, `audit_logs` | Steps 1, 2 (`users`), 5 (`pins`) | No *(references `pins`)* |
| 8 | `20261225200008_create_heritage_contributions.sql` | `heritage_contributions` | `D-POSTGIS`, Steps 1, 2 (`users`), 3 (`pin_categories`), 5 (`pins`) | **Yes** |

### 2.2 Deferred migrations (not created)

| Planned Migration | Table | Blocking Decision | Reason Deferred |
| --- | --- | --- | --- |
| `..._create_auth_sessions.sql` | `auth_sessions` | `Q-03` (Auth ADR) | Cookie sessions vs access JWT + opaque refresh tokens remains unresolved; zero core tables depend on `auth_sessions`. |
| `..._create_notifications.sql` | `notifications` | `Q-13` | P0 vs P1 priority, exact event taxonomy, and payload shapes remain unconfirmed; zero core tables depend on `notifications`. |

---

## 3. Phase C — Implemented Database Objects

- **Tables created in SQL (11 of 13 application tables):** `users`, `pin_categories`, `service_area_boundaries`, `pins`, `pin_photos`, `pin_confirmations`, `pin_progress_feedback`, `pin_status_history`, `flags`, `audit_logs`, `heritage_contributions`.
- **UUID strategy:** Built-in `gen_random_uuid()` on every primary key; zero UUID extensions (`uuid-ossp`, `pgcrypto`) used.
- **Email guarantees (`users`):**
  - DB level: `uq_users_email UNIQUE (email)` + `chk_users_email_canonical CHECK (char_length(email) > 0 AND email = LOWER(email) AND email !~ '[[:space:]]')` (non-empty, PostgreSQL `LOWER()` lowercase, no POSIX `[[:space:]]` whitespace, unique).
  - Service level (not delegated solely to DB): trimming, locale-independent lowercasing, full Unicode whitespace rejection, control-character rejection, syntax validation, and max length (`D-LEN`).
- **Users required fields & deferred constraints (`users`):**
  - `display_name` is `TEXT NOT NULL` (no DB length `CHECK` constraint implemented; limits deferred under `D-LEN`).
  - `preferred_language` is `TEXT NOT NULL DEFAULT 'en'` with **no** DB allowlist `CHECK` constraint. Multilingual support is a product requirement with English (`en`), Afaan Oromo (`om`), and Amharic (`am`) as the initial planned application languages (additional languages may be considered later).
- **Pins required fields & deferred pin-level duplicate link (`pins`):**
  - `title` and `description` are `TEXT NOT NULL` (no DB length `CHECK` constraints implemented; limits deferred under `D-LEN`).
  - Pin-level `duplicate_of_pin_id`, `fk_pins_duplicate_of`, `chk_pins_no_self_duplicate`, and `idx_pins_duplicate_of` are **not** implemented (deferred under `D-DUP`).
  - Separately, `flags.duplicate_candidate_pin_id` (with `fk_flags_duplicate_candidate` `ON DELETE SET NULL` and `chk_flags_no_self_duplicate_candidate`) **is** implemented in Migration 7.
- **Moderation flags (`flags`):**
  - `chk_flags_reason` enforces the **eight provisionally approved `Q-15` reason values**: `DUPLICATE`, `MISINFORMATION`, `SPAM`, `HARASSMENT`, `PRIVACY_CONCERN`, `UNSAFE_CONTENT`, `OFF_TOPIC`, `OTHER`.
  - Lifecycle checks (`chk_flags_status`, `chk_flags_review_lifecycle`, `chk_flags_reviewed_at_order`) and partial unique index `uq_flags_active_pin_reporter` are implemented.
- **Audit logs (`audit_logs`):**
  - Enforces `chk_audit_logs_actor_role`, `chk_audit_logs_actor_role_pairing`, JSON object checks (`chk_audit_logs_before_data_object`, `chk_audit_logs_after_data_object`), and append-only `BEFORE UPDATE OR DELETE` / `BEFORE TRUNCATE` triggers. Triggers alone do **not** stop a table owner or superuser; separate migration/owner and runtime roles remain required (`D-ROLES`).
- **Heritage contributions (`heritage_contributions`):**
  - `heritage_pin_type TEXT NOT NULL DEFAULT 'CULTURAL_PLACE' CHECK (heritage_pin_type = 'CULTURAL_PLACE')`.
  - Composite FK `fk_heritage_contrib_proposed_category` → `pin_categories (id, pin_type) ON DELETE RESTRICT` (`MATCH SIMPLE`).
  - Composite FK `fk_heritage_contrib_target_pin` → `pins (id, type) ON DELETE RESTRICT` (`MATCH SIMPLE`).
  - Composite FK `fk_heritage_contrib_resulting_pin` → `pins (id, type) ON DELETE SET NULL (resulting_pin_id)` (PostgreSQL 15+ column-list `SET NULL` preserving `NOT NULL` `heritage_pin_type`).
  - Bidirectional CHECK `chk_heritage_contrib_resulting_pin` (`NOT NULL` iff `contribution_type = 'NEW_PLACE' AND status = 'APPROVED'`; `NULL` for all other combinations).
- **Pin status history (`pin_status_history`):**
  - Explicit domain checks on `old_status` (`NULL` or valid status) and `new_status` (valid status).
  - `chk_pin_status_history_transition` enforcing `old_status IS NULL AND new_status = 'OPEN'`, or non-null `old_status <> new_status`.
  - Partial unique index `uq_pin_status_history_initial` (`UNIQUE (pin_id) WHERE old_status IS NULL`).
  - `chk_pin_status_history_actor` (`source = 'SYSTEM' OR actor_id IS NOT NULL`) and non-empty `reason`.
  - Note: Atomic pin creation + initial `OPEN` row insertion is a transactional service-layer invariant (see `ducs/DATABASE_SCHEMA_DESIGN.md` Section 8.2).
- **Public media visibility (`pin_photos`):**
  - `exif_stripped BOOLEAN NOT NULL DEFAULT FALSE`, `deleted_at TIMESTAMPTZ NULL`, partial index `idx_pin_photos_pin_active` on `(pin_id, sort_order, id ASC) WHERE deleted_at IS NULL AND exif_stripped = TRUE`.
  - Public queries must join `pins` and require `pp.exif_stripped = TRUE AND pp.deleted_at IS NULL AND p.visibility = 'PUBLIC'`.
- **Triggers implemented (10 triggers across 2 shared functions):**
  - `set_updated_at()` on `users`, `pin_categories`, `pins`, `pin_progress_feedback`, `flags`, `heritage_contributions`.
  - `prevent_append_only_mutation()` (`BEFORE UPDATE OR DELETE` row-level + `BEFORE TRUNCATE` statement-level) on `pin_status_history` and `audit_logs`.
- **Foreign-key delete behavior:** `RESTRICT` across accountability, participation, media, moderation, and category FKs; `SET NULL` on `flags.duplicate_candidate_pin_id` and `ON DELETE SET NULL (resulting_pin_id)` on `heritage_contributions` (preserving `NOT NULL` `heritage_pin_type`; hard-deleting a pin referenced by an `APPROVED` `NEW_PLACE` row is still blocked by `chk_heritage_contrib_resulting_pin`); **zero** `ON DELETE CASCADE` clauses in implemented migrations. *(Pin-level `pins.duplicate_of_pin_id` is not implemented — deferred under `D-DUP`.)*
- **Spatial constraints & indexes:** `geometry(Point, 4326)` on `pins.location` and `heritage_contributions.proposed_location`, `geometry(MultiPolygon, 4326)` on `service_area_boundaries.geom`, SRID/non-empty/bounds/validity checks, `idx_pins_location_public_gist`, and `idx_service_area_geom_gist`. No `idx_pins_location_geog_gist` created yet (kept optional per design Section 9).
- **Query-aligned indexes (27 implemented):** `uq_users_email`, `idx_users_role_status`, `idx_pin_categories_type_active`, `uq_active_service_area_boundary`, `idx_service_area_geom_gist`, `idx_pins_location_public_gist`, `idx_pins_public_recent`, `idx_pins_public_type_created`, `idx_pins_public_list`, `idx_pins_public_category`, `idx_pins_public_verification`, `idx_pins_neighborhood_lower`, `idx_pins_author_created`, `idx_pins_updates_expires`, `idx_pin_photos_pin_active`, `idx_pin_confirmations_user`, `idx_pin_progress_feedback_pin_fb`, `uq_pin_status_history_initial`, `idx_pin_status_history_pin_created`, `uq_flags_active_pin_reporter`, `idx_flags_queue`, `idx_flags_pin`, `idx_audit_logs_created`, `idx_audit_logs_entity`, `idx_audit_logs_actor`, `idx_heritage_contrib_status`, and `idx_heritage_contrib_pin`. *(No `idx_pins_duplicate_of` — deferred under `D-DUP`.)*

---

## 4. Phase D — Provisioning Documentation (`D-ROLES` & `D-POSTGIS`)

> **NOT EXECUTED.** The SQL commands below are illustrative provisioning templates requiring explicit approval (`D-ROLES`, `D-POSTGIS`) and DBA/operator execution outside the Task 2 migration runner.

### 4.1 Database roles (`D-ROLES`)

- **Migration / owner role** (illustrative: `echomap_migrator`): owns tables, sequences, trigger functions, and `schema_migrations`; runs `migrate` / `migrate:status` during controlled releases only. Never used by the running API server.
- **Runtime application role** (illustrative: `echomap_app`): non-superuser, non-owner, `NOINHERIT`, no DDL privileges.
- **Why triggers alone are insufficient:** Table owners and superusers can revoke/re-grant privileges, execute `TRUNCATE`, or disable/drop triggers. Role separation is mandatory for enforceable append-only protection on `audit_logs` and `pin_status_history`.
- **Environment config gap:** `backend/src/config/env.ts` currently validates only a single `DATABASE_URL`. Supporting `D-ROLES` cleanly requires supplying separate credentials (e.g., `MIGRATION_DATABASE_URL` for CLI release steps and `DATABASE_URL` for runtime API — naming to be approved before changing `env.ts` or `migrate-cli.ts`).

**Illustrative external provisioning template (post-approval, NOT executed):**
```sql
-- Run once as cluster admin / DBA (replace placeholders with secret-managed passwords)
CREATE ROLE echomap_migrator WITH LOGIN PASSWORD '<secret>' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
CREATE ROLE echomap_app      WITH LOGIN PASSWORD '<secret>' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;

REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO echomap_migrator;
GRANT USAGE ON SCHEMA public TO echomap_app;

-- After running migrations as echomap_migrator:
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC;

-- Append-only tables: SELECT and INSERT only (no UPDATE, DELETE, TRUNCATE, TRIGGER, REFERENCES)
GRANT SELECT, INSERT ON TABLE pin_status_history, audit_logs TO echomap_app;

-- Mutable application tables (adjust if notifications/auth_sessions are added later)
GRANT SELECT, INSERT, UPDATE ON TABLE users, pin_categories, pins, pin_photos, flags, heritage_contributions TO echomap_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE pin_progress_feedback TO echomap_app;
GRANT SELECT, INSERT, DELETE ON TABLE pin_confirmations TO echomap_app;
GRANT SELECT ON TABLE service_area_boundaries TO echomap_app;
-- schema_migrations: no runtime access required (or SELECT-only if read-only health/status ever needs it)
```

*(Note: verify `pin_photos` soft-delete vs hard-delete policy under `Q-11`/`Q-14`, and `service_area_boundaries` write privileges if an admin endpoint manages boundaries later.)*

### 4.2 PostGIS 3.7 provisioning (`D-POSTGIS`)

- **Required capability:** PostGIS 3.7 in `public` (or agreed schema on `search_path`) providing `geometry(Point, 4326)`, `geometry(MultiPolygon, 4326)`, `ST_SRID`, `ST_IsEmpty`, `ST_IsValid`, `ST_X`, `ST_Y`, `ST_Covers`, `ST_DWithin`, `ST_Distance`, `ST_MakeEnvelope`, `ST_MakePoint`, `ST_SetSRID`, and GiST operator classes.
- **No extensions in migrations:** `backend/migrations/README.md` forbids enabling extensions inside migrations.
- **Approval needed before executing Steps 4, 5, and 8:** Confirm who enables PostGIS 3.7 in dev/staging/prod, which schema holds it, and whether local developer Docker/PostgreSQL images pre-enable it.

**Illustrative provisioning & read-only verification commands (NOT executed):**
```sql
-- Provisioning (DBA / infrastructure prerequisite only):
CREATE EXTENSION IF NOT EXISTS postgis;

-- Read-only verification before running migrations:
SELECT version();
SELECT extname, extversion FROM pg_extension WHERE extname = 'postgis';
SELECT PostGIS_Full_Version();
```

---

## 5. Phase E — Automated Validation Results

All validation ran locally with **no PostgreSQL connection**. `backend/package.json` still has no configured `test` script (`echo "Error: no test specified" && exit 1`), so tests were executed with the already-installed local `tsx` binary using Node's built-in `node:test` runner (no dependencies added).

| Check | Command | Result |
| --- | --- | --- |
| **TypeScript typecheck** | `npm --prefix backend run typecheck` | **PASS** (exit 0, zero errors) |
| **Backend build** | `npm --prefix backend run build` | **PASS** (exit 0, zero errors) |
| **Automated tests (mocked + static SQL)** | `./node_modules/.bin/tsx --test backend/tests/migration-runner.test.ts backend/tests/schema-migrations.test.ts` | **PASS** (3 suites, **22 passed**, 0 failed, 0 skipped, ~848ms) |

### What the 22 automated tests verified
- **Existing read-only status suite (`migration-runner.test.ts` — 6 tests):** applied/pending/modified/missing reporting, absent `schema_migrations` read-only safety, zero mutating SQL in status check, `runMigrations()` tracking table initialization, error propagation on existence/select failures.
- **Runner discovery/integrity/transaction suite (`schema-migrations.test.ts` — 7 tests):** `.sql`-only discovery in ascending order (ignoring non-SQL files), missing-directory error, deterministic SHA-256 checksums, skipping applied migrations, rejecting modified checksums and missing applied files before executing SQL, rolling back failed migrations without tracking records and halting subsequent files, unlocking advisory lock & passing unlock error to `client.release`, deterministic plan ordering.
- **SQL migration static validation, mocked dry-run & regression suite (`schema-migrations.test.ts` — 9 tests):**
  - Core static checks (5 tests): exact 8 implemented migrations and timestamp naming (confirming `auth_sessions` and `notifications` are absent), zero top-level `BEGIN`/`COMMIT`/`ROLLBACK`/`SAVEPOINT`, zero `CONCURRENTLY`, zero `CREATE EXTENSION`/`CREATE ROLE`/`ALTER ROLE`/`GRANT`/`REVOKE`/`DROP DATABASE`/`DROP TABLE`, zero forbidden extensions (`uuid_generate_v4`/`citext`/`pg_trgm`), zero `ON DELETE CASCADE`, balanced parentheses, complete table/FK/function dependency ordering, presence of approved constraints/composite FKs/triggers (and zero `INSERT INTO` seed rows in `pin_categories` or `service_area_boundaries`), and end-to-end mocked `runMigrations()` applying all 8 files in order (8 `BEGIN` / 8 `COMMIT`) and skipping all 8 on a second run.
  - Focused regression checks (4 tests):
    1. **Users:** required `display_name TEXT NOT NULL` and `preferred_language TEXT NOT NULL DEFAULT 'en'`; absence of removed `chk_users_display_name_length`, `chk_users_preferred_language`, and equivalent `CHECK` constraints.
    2. **Pins:** required `title TEXT NOT NULL` and `description TEXT NOT NULL`; absence of removed `D-DUP` elements (`duplicate_of_pin_id`, `fk_pins_duplicate_of`, `chk_pins_no_self_duplicate`, `idx_pins_duplicate_of`) and removed `D-LEN` length `CHECK` constraints.
    3. **Moderation & audit:** exact 8 provisionally approved `Q-15` flag reasons in `chk_flags_reason`, flag lifecycle and active-flag uniqueness (`uq_flags_active_pin_reporter`), audit actor-role pairing, JSONB object checks, and append-only `UPDATE`/`DELETE`/`TRUNCATE` triggers.
    4. **Heritage:** bidirectional `chk_heritage_contrib_resulting_pin` invariant, `CULTURAL_PLACE` discriminator and composite FKs (including `ON DELETE SET NULL (resulting_pin_id)`), review completeness/timing checks, and `proposed_location` validation.

### Live Local Development Verification (user-verified)

The user subsequently inspected and verified the **local development** database:
- **Engine:** PostgreSQL 18 + PostGIS 3.7.0.
- **Migration status:** All 8 migrations applied; **zero pending, modified, or missing migrations**.
- **Inspected metadata & constraints:**
  - Live `schema_migrations` records and checksums inspected.
  - `pin_confirmations` uniqueness constraint inspected: currently enforces pin-wide `UNIQUE (pin_id, user_id)` (a future additive migration is proposed for `D-EDIT-VERIFY` Option B verification rounds; see `ducs/DATABASE_SCHEMA_DESIGN.md` Section 5.6).
  - `pins` constraints inspected: `chk_pins_administrative_status` currently allows all four statuses (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED`) for every pin type; approved `D-STAT` type/status combinations are **not yet enforced** by that constraint and require a future additive migration plus matching backend validation.

*(Scope distinction: This verification applies to **local development only**. Staging and production migrations have **NOT** been executed.)*

### Tests NOT performed (do not assume passed)
- **Behavioral constraint & trigger runtime tests** (rejecting non-canonical emails, rejecting non-`CULTURAL_PLACE` heritage categories/pins, rejecting invalid bidirectional `resulting_pin_id` combos, rejecting duplicate initial `pin_status_history` rows, rejecting `UPDATE`/`DELETE`/`TRUNCATE` on `audit_logs` and `pin_status_history`, verifying `echomap_app` cannot bypass append-only protection).
- **Staging / production migration execution** and live PostgreSQL 15+ column-list `ON DELETE SET NULL (resulting_pin_id)` runtime behavior test.

---

## 6. Historical Task 4 Authoring Safety Note

During original Task 4 SQL authoring (before the user's subsequent local dev migration run):
- Dependencies added or lockfile changed: **No**
- Backup files touched (`ducs/BACKEND_MODULE_INVENTORY.backup.md`, `backend/src/config/swagger.ts.backup`): **No**
- Git commits, pushes, merges, resets, or discards performed: **No**
- Existing Task 2 migration runner (`migration-runner.ts`, `migration-types.ts`, `migrate-cli.ts`) modified: **No**

---

## 7. Remaining Steps (Post-Local-Dev Verification)

1. Review and approve proposed additive Phase 2 migrations before creating SQL files:
   - `auth_sessions` (`Q-03` — approved server-side cookie sessions).
   - Email verification token storage (`Q-04` — required before launch).
   - `pins.duplicate_of_pin_id` + index (`D-DUP` — moderator link/unlink).
   - `D-STAT` type/status combination `CHECK` constraint on `pins` (replacing/supplementing current `chk_pins_administrative_status`).
   - `D-EDIT-VERIFY` Option B verification-round schema (`pin_verification_rounds`, `pin_confirmations.verification_round_id`, per-round uniqueness).
   - `notifications` (`Q-13`, once priority & taxonomy are confirmed).
2. Resolve **`D-ROLES`**, provision separate migration/owner and runtime roles, and approve wiring separate migration vs runtime credentials in deployment/`env.ts`.
3. Add and run live behavioral integration tests against a disposable PostgreSQL 18 + PostGIS 3.7 database.
4. Execute migrations in **staging and production** only after approval, PostGIS provisioning (`D-POSTGIS`), and backups.
5. Resolve **`Q-01`**, **`Q-12`**, and **`Q-16`** before authoring any seed data scripts (boundaries, categories, curated heritage places).
