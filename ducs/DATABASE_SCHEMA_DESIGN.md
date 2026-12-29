# EchoMap Jimma — Database Schema Design (Proposal)

| Field | Value |
| --- | --- |
| Document | `ducs/DATABASE_SCHEMA_DESIGN.md` |
| Project | EchoMap Jimma (`metide40/Team-Zeus`) |
| Task | Task 3 — Application Database Schema Design |
| Status | **Approved design (Task 3) — 8 migrations / 11 tables applied to local dev PostgreSQL 18 + PostGIS 3.7.0 (staging/prod NOT yet applied)** |
| Database | PostgreSQL 18 + PostGIS 3.7 |
| API Base Path | `/api/v1` |
| Owner | Chara Tolosa (Lucky) — Backend Lead |
| Reviewers | Adil Abde (Frontend), Muaz Tahir (Dashboard), Meti (Mentor) |
| Revision | Final pre-approval design revision (`create_users.sql` / conditional `create_auth_sessions.sql` split, bidirectional `heritage_contributions.resulting_pin_id` CHECK, DB vs service email validation guarantees) |
| Implementation Status | See `ducs/DATABASE_IMPLEMENTATION_REPORT.md` (8 unblocked migrations created and verified as applied in local dev PostgreSQL 18 + PostGIS 3.7.0; `create_auth_sessions.sql` deferred on `Q-03`, `create_notifications.sql` deferred on `Q-13`; staging/production execution, email-verification token storage, `D-STAT` constraint, `D-DUP` column, and `D-EDIT-VERIFY` Option B verification-round schema remain future additive migrations) |

> **Scope notice:** This document is the approved Task 3 database design reference updated with approved Phase 2 decisions and proposed future additive designs. Existing 8 migrations have been applied to local development PostgreSQL 18 + PostGIS 3.7.0 (staging/production not yet executed). Any newly added proposal (including `pin_verification_rounds`) is **proposed design pending review — not yet implemented**.

---

## 1. Design Overview and Scope

This document proposes the initial relational and geospatial database schema for **EchoMap Jimma**, a community-powered mapping platform for Jimma City, Ethiopia covering three top-level content experiences:

1. **Local Problems** (`PROBLEM`): infrastructure issues, evidence photos, community confirmations, progress feedback, and transparent administrative status tracking.
2. **Community Updates** (`COMMUNITY_UPDATE`): neighborhood announcements, notices, alerts, and events with optional expiry/archival.
3. **Historical & Cultural Places** (`CULTURAL_PLACE`): curated landmarks and moderated community suggestions/corrections with source attribution.

### Core architectural goals

- Single authoritative PostgreSQL 18 + PostGIS 3.7 database owned exclusively by the Backend.
- Strict separation between:
  - **Community verification state** (`UNCONFIRMED` / `COMMUNITY_CONFIRMED`) vs **administrative progress status** (`OPEN` / `IN_PROGRESS` / `RESOLVED` / `ARCHIVED`).
  - **Administrative progress status** vs **content visibility** (`PUBLIC` / `HIDDEN` / `REMOVED`).
  - **Public pin status history** (`pin_status_history`) vs **privileged platform audit logs** (`audit_logs`).
- Compatibility with the approved **Task 2 migration runner** (`backend/src/database/migration-runner.ts`).
- No silently invented business rules, Jimma coordinates, kebele boundaries, verification thresholds, or duplicate radii.

### Non-goals for this design

- Executable SQL migration files (deferred until after design approval).
- Seed data containing unvalidated Jimma boundaries, kebeles, or heritage coordinates.
- Municipal ERP/dispatch integration tables.
- Push/email delivery provider tables (P2).
- Offline sync or mobile-native storage schemas.
- Public social graph, comments/threads, DMs, or general chat tables.

---

## 2. Source Documents and Existing Implementation Inspected

### 2.1 Documentation inspected (`ducs/`)

| Document | Role | Status in docs |
| --- | --- | --- |
| `ducs/PRD.md` | Product requirements, roles, business rules, P0/P1/P2 scope | Consolidated draft v1.0 |
| `ducs/SYSTEM_ARCHITECTURE.md` | Architecture, conceptual data model, PostGIS/media/RBAC baseline | Proposed v1.0 |
| `ducs/API_CONTRACT.md` | Authoritative REST endpoint contract (`/api/v1`) | Initial draft |
| `ducs/BACKEND_MODULE_INVENTORY.md` | Eight backend modules, responsibilities, business rules | Proposed v2.0 |
| `ducs/BACKEND_IMPLEMENTATION_PLAYBOOK.md` | Phased implementation rules, DB conventions, open decisions | Proposed v1.0 |
| `ducs/DECISIONS_AND_OPEN_QUESTIONS.md` | Adopted decisions (`D-01`–`D-12`) and open questions (`Q-01`–`Q-17`) | Active register |
| `ducs/IMPLEMENTATION_PLAN.md` | Phase checklist and P0/P1 priorities | Planning |
| `ducs/TEAM_ASSIGNMENTS.md` | Ownership boundaries and RACI | Active |
| `ducs/README.md` | Documentation index and overview | Planning |

*(Backup file `ducs/BACKEND_MODULE_INVENTORY.backup.md` was left untouched and not used as authoritative.)*

### 2.2 Existing backend implementation inspected

| File | Key findings relevant to schema design |
| --- | --- |
| `backend/src/config/env.ts` | Validates `NODE_ENV`, `PORT`, `DATABASE_URL` (`postgres://` or `postgresql://`). |
| `backend/src/config/database.ts` | Centralized `pg.Pool` (`max: 10`, `idleTimeoutMillis: 30000`, `connectionTimeoutMillis: 5000`). |
| `backend/src/config/swagger.ts` | Defines OpenAPI 3.0.3 with base `/api/v1`, eight module tags, `BearerAuth` (JWT), and `ApiError`. |
| `backend/src/app.ts` | Implements `/api/v1/health` and `/api/v1/health/database` (currently returns `{ success, message, timestamp }`). |
| `backend/src/server.ts` | Startup env validation, DB check, graceful shutdown closing pool. |
| `backend/src/database/migration-types.ts` | Type definitions for runner options and migration status results. |
| `backend/src/database/migration-runner.ts` | Discovers `*.sql` in `backend/migrations/`, sorts lexicographically, SHA-256 checksums, advisory lock `1162103887`, wraps **each migration file in `BEGIN` ... `COMMIT`**, tracks applied files in `schema_migrations`, read-only `getMigrationStatus()`. |
| `backend/src/database/migrate-cli.ts` | CLI entry point for `up`/`migrate` and `status`. |
| `backend/tests/migration-runner.test.ts` | Mocked unit tests confirming read-only status and runner initialization. |
| `backend/migrations/README.md` | Naming `YYYYMMDDHHMMSS_description.sql`; no `BEGIN`/`COMMIT` inside SQL files; does not manage roles or PostgreSQL extensions. |
| `backend/package.json` | Express 5, `pg` 8, TypeScript ~6, `tsx`, `dotenv`, Swagger. No ORM or query builder installed. |

### 2.3 Conflicts and ambiguities detected across documents

| ID | Topic | Conflict / ambiguity | Schema impact & recommendation |
| --- | --- | --- | --- |
| C-01 | Repository topology | `PRD.md`, `IMPLEMENTATION_PLAN.md`, `TEAM_ASSIGNMENTS.md`, `README.md`, and `D-01` describe **three separate repositories**; `SYSTEM_ARCHITECTURE.md` header says three repos while Sections 1 & 3 describe **monorepo workspaces**; `BACKEND_IMPLEMENTATION_PLAYBOOK.md` references `apps/web` and `apps/mobile` (though native mobile apps are a non-goal in `PRD.md`). Actual repo `Team-Zeus` is a monorepo with `backend/`, etc. | No direct DB schema impact (single PostgreSQL/PostGIS DB owned by Backend). Confirm canonical wording with team. |
| C-02 | Moderator vs Admin for status updates | `PRD.md` `ADM-05` says "Authorized **administrators** can apply administrative status updates with a reason", whereas `Q-08` (now **approved**), `PRD.md` Sections 6.4 & 8.2, `SYSTEM_ARCHITECTURE.md` Section 9, and `API_CONTRACT.md` Section 7 allow **Moderator+** (`MODERATOR` and `ADMIN`). | Schema supports both (`source IN ('MODERATOR', 'ADMIN', 'SYSTEM')` and `actor_id` FK). **Resolved by `Q-08`:** moderators may change administrative status, review flags, hide/restore content, and review heritage contributions; user/role/config/category management remain admin-only. Audit-log visibility scope for moderators remains to be specified. |
| C-03 | Authentication strategy | **Resolved by `Q-03`:** server-side sessions with opaque cryptographically random tokens (hashed in DB) delivered via `HttpOnly` cookies + CSRF protection; Argon2id approved for password hashing. Previously, `backend/src/config/swagger.ts` defined `BearerAuth` (JWT) and `API_CONTRACT.md` assumed `/auth/refresh`. | `auth_sessions` is **NOT yet implemented** in the 8 existing migrations — it must be added via a future additive migration (`create_auth_sessions.sql`). See Section 5.2 for required columns and remaining configurable implementation parameters. |
| C-04 | Duplicate merge/link workflow | **Resolved by `D-DUP`:** suggest nearby candidates before submission; never auto-reject or auto-merge; moderators control link/unlink while preserving originals, authorship, confirmations, and audit history. | **Proposed future additive migration (NOT implemented in Migration 5):** nullable `pins.duplicate_of_pin_id` self-FK referencing the canonical pin, indexed, with audit logging on link/unlink. Existing `flags.duplicate_candidate_pin_id` (Migration 7) represents only a suspected duplicate attached to a flag, not a permanent link. Moderator link/unlink API endpoints remain contract work. |
| C-05 | Error/success response envelope | `API_CONTRACT.md` defines `{ data, meta }` and `{ error: { code, message, details } }`. Existing `backend/src/app.ts` health endpoints return `{ success, message, timestamp }`. | No DB schema impact; reconcile API response envelope during Phase 3. |
| C-06 | `administrative_status` on non-`PROBLEM` pins | **Resolved by `D-STAT`:** `PROBLEM` allows `OPEN`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED`; `COMMUNITY_UPDATE` and `CULTURAL_PLACE` allow only `OPEN`, `ARCHIVED`. | Existing Migration 5 enforces only the shared domain CHECK (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED`). Enforcing valid type/status combinations requires **application-level validation and a future additive DB constraint**. |
| C-07 | PostGIS extension ownership | `backend/migrations/README.md` states migration commands "never ... enable/disable PostgreSQL extensions", whereas migrations defining `geometry(...)` columns require PostGIS to already be enabled. | Do **not** silently run `CREATE EXTENSION postgis` inside an application migration without explicit team/DBA approval; pre-provision PostGIS or approve a dedicated prerequisite step. |
| C-08 | `notifications` priority | `API_CONTRACT.md` specifies `/notifications` endpoints; `PRD.md` marks `NOT-01`/`NOT-02` as **P1**; `Q-13` keeps P0 vs P1 open. | Design `notifications` completely, but place it in a separate P1 migration step so it can be approved or deferred cleanly. |

---

## 3. Proposed Entity List

### 3.1 Existing infrastructure table (Task 2 — do NOT modify)

| Table | Owner | Responsibility |
| --- | --- | --- |
| `schema_migrations` | System / Migration Runner | Tracks executed SQL migration files (`id`, `name`, `checksum`, `applied_at`). Already managed by `backend/src/database/migration-runner.ts`. |

### 3.2 Proposed application tables

| # | Table | Priority | Owning Module | Responsibility |
| --- | --- | --- | --- | --- |
| 1 | `users` | P0 | Auth / Users | User accounts, authentication credentials, platform role, account lifecycle status, and language preference. |
| 2 | `auth_sessions` | P0 | Auth | Persisted server-side session / refresh-token records supporting rotation, expiry, and revocation. |
| 3 | `pin_categories` | P0 | Reports (`categories`) | Managed lookup table of valid categories per pin type, avoiding rigid ENUM migrations. |
| 4 | `pins` | P0 | Reports (`pins`, `locations`, `community-updates`, `heritage`) | Core geospatial record for `PROBLEM`, `COMMUNITY_UPDATE`, and `CULTURAL_PLACE` pins. |
| 5 | `pin_photos` | P0 | Reports (`media`) | Metadata and object-storage keys for validated, EXIF-stripped images attached to pins. |
| 6 | `pin_confirmations` | P0 | Reports (`confirmations`) | Unique community corroborations ("Confirm this report") per user per pin. |
| 7 | `pin_progress_feedback` | P0 | Reports (`feedback`) | Separate user feedback (`STILL_ACTIVE` / `APPEARS_RESOLVED`) per user per pin; never alters `administrative_status`. |
| 8 | `pin_status_history` | P0 | Reports (`status-history`) / Moderation | Immutable chronological history of administrative status changes, visible on public pin detail views. |
| 9 | `flags` | P0 | Moderation | User-submitted content/duplicate reports and moderator review lifecycle. |
| 10 | `audit_logs` | P0 | Audit | Append-only, redacted, privileged record of administrative and security-relevant actions. |
| 11 | `heritage_contributions` | P1 | Reports (`heritage`) / Moderation | Community-suggested new heritage places or corrections/additions awaiting moderator review. |
| 12 | `notifications` | P1* | Notifications | In-app notification records and read state (`*`confirm P0 vs P1 per `Q-13`). |
| 13 | `service_area_boundaries` | P0 infra (conditional) | Reports (`locations`) / System | Versioned PostGIS boundary polygons (Jimma City service area) for `ST_Covers` geofencing once `Q-01` is validated. |

**Why no separate `roles`, `permissions`, `community_updates`, or `cultural_places` tables?**
- Roles are fixed at three values (`RESIDENT`, `MODERATOR`, `ADMIN`) per the approved inventory and playbook; adding RBAC policy tables now would be speculative over-engineering.
- `COMMUNITY_UPDATE` and `CULTURAL_PLACE` share core discovery, geospatial, media, visibility, flagging, and ownership attributes with `PROBLEM` pins and are explicitly modeled under the single `/pins` resource. Nullable `expires_at` and `source_attribution` handle their type-specific metadata cleanly without polymorphic joins.
- `pin_status_history` and `audit_logs` remain separate because status history is domain-specific and publicly readable on visible pins, while `audit_logs` is platform-wide, privileged, and restricted.
- `neighborhoods`/`kebeles` lookup table is intentionally omitted until `Q-02` provides authoritative pilot boundaries; `pins.neighborhood` stays nullable `TEXT`.

---

## 4. Key Architectural Decisions

### 4.1 Primary key strategy: UUID (`gen_random_uuid()`)

- Matches `API_CONTRACT.md` ("Use UUID identifiers") and `SYSTEM_ARCHITECTURE.md`.
- `gen_random_uuid()` is **built into PostgreSQL 18** (no `pgcrypto` or `uuid-ossp` extension required).
- Prevents exposing sequential record counts or creation rate on public resources (`users`, `pins`, `pin_photos`, `flags`).
- *Alternative considered:* PostgreSQL 18 also provides built-in `uuidv7()`, which improves B-tree locality for append-only high-write tables (`audit_logs`, `notifications`, `pin_status_history`). This proposal uses `gen_random_uuid()` uniformly for consistency and privacy, while flagging `uuidv7()` as an optional optimization for append-only internal logs if write volume grows.

### 4.2 Lookup table vs PostgreSQL ENUM vs `TEXT + CHECK`

| Approach | Used for | Rationale |
| --- | --- | --- |
| **Lookup table (`pin_categories`)** | Categories per pin type | Categories are explicitly provisional (`PRD.md` 8.1), require Dashboard management (`BACKEND_MODULE_INVENTORY.md` 4.3B/7), and repeat `OTHER` across all three pin types. A composite key `(id, pin_type)` allows `pins` to enforce type-category compatibility directly via FK. |
| **`TEXT + CHECK (col IN (...))`** | Fixed state machines (`role`, `account_status`, `type`, `community_verification_state`, `administrative_status`, `visibility`, `feedback`, `flag.reason`, `flag.status`, `status_history.source`, `contribution_type`, `contribution.status`) | Task 2 wraps every migration file in `BEGIN` ... `COMMIT`. Adding and immediately referencing a PostgreSQL `ENUM` value cannot happen safely in a single transaction block, and renaming/removing enum labels requires complex DDL. `TEXT + CHECK` stays readable, works directly with `pg` string values, and evolves cleanly inside transactional migrations. |
| **PostgreSQL `ENUM`** | *Not recommended for MVP* | Offers marginal storage savings (4 bytes) at the cost of rigid migrations and transaction restrictions. |

### 4.3 Timestamps and shared trigger functions

- All timestamps use **`TIMESTAMPTZ NOT NULL DEFAULT NOW()`** stored in UTC and serialized as ISO 8601 UTC strings by the API.
- `updated_at` is maintained consistently via a shared trigger function `set_updated_at()` on mutable tables (`users`, `pin_categories`, `pins`, `pin_progress_feedback`, `flags`, `heritage_contributions`), ensuring consistency even across multiple SQL write paths.
- Append-only tables (`pin_status_history`, `audit_logs`) attach a shared `prevent_append_only_mutation()` trigger function (`BEFORE UPDATE OR DELETE`, plus `BEFORE TRUNCATE`) as **defense-in-depth** alongside mandatory PostgreSQL role separation (see Section 12.1).

### 4.4 Derived counts vs stored counters

- Do **not** store denormalized `confirmation_count`, `still_active_count`, or `appears_resolved_count` columns on `pins` in the initial schema.
- For MVP scale, indexed `COUNT(*)` aggregations / lateral joins avoid stale counts, race conditions, and complex trigger maintenance.
- `pins.community_verification_state` **is** stored because it is a primary filter (`GET /pins?communityVerificationState=...`) and is transitioned explicitly inside a transaction by the backend service using the configured `VERIFICATION_QUORUM` env setting (never hardcoded in SQL).
- If profiling later shows high read pressure on list views, cached counters or materialized views can be introduced in a subsequent migration.

### 4.5 Email normalization and uniqueness

A functional index on `LOWER(email)` alone is **not sufficient**: `' Alice@Example.com '` and `'alice@example.com'` would not collide because leading/trailing whitespace changes the indexed expression, and unnormalized values could be persisted directly. Email normalization and validation are therefore split explicitly between **database-level guarantees** and **broader service-layer guarantees**:

- **Service-layer guarantees (canonical before validation, lookup, or write):**
  - Apply one shared normalization and validation helper across registration, login, duplicate checks, profile reads/updates, and any future password-reset/verification flow:
    1. Trim surrounding whitespace (e.g., `.trim()`, which strips ASCII and Unicode leading/trailing whitespace).
    2. Convert the address to lowercase using a locale-independent method (e.g., `.toLowerCase()`) before persistence or lookup.
    3. Reject empty addresses.
    4. Reject internal whitespace, **including Unicode whitespace** not necessarily matched by PostgreSQL's POSIX `[[:space:]]` class.
    5. Reject control characters (not covered by `[[:space:]]`).
    6. Reject malformed email syntax and enforce max email length once confirmed in `D-LEN` (do not silently invent a project limit here; note RFC 5321 defines 254 octets as a technical ceiling if adopted).
- **Database-level guarantees (defense-in-depth on the stored column):**
  ```sql
  CHECK (
    char_length(email) > 0
    AND email = LOWER(email)
    AND email !~ '[[:space:]]'
  )
  ```
  Plus a plain unique constraint on the stored column:
  ```sql
  CONSTRAINT uq_users_email UNIQUE (email)
  ```
  The database guarantees that every stored `email`:
  - Is **not empty** (`char_length(email) > 0`).
  - Is stored in **lowercase** as evaluated by PostgreSQL's `LOWER()` under the database locale/ctype.
  - Contains **no whitespace matched by PostgreSQL's POSIX `[[:space:]]` character class**.
  - Is **unique** (`CONSTRAINT uq_users_email UNIQUE (email)`).
- **What the database CHECK alone does NOT guarantee:**
  - `email !~ '[[:space:]]'` does **not** guarantee rejection of every possible Unicode whitespace character or control character across all encodings/locales. Trimming, full Unicode whitespace rejection, control-character rejection, and syntax validation remain **service-layer guarantees** and must not be delegated solely to the database constraint.
- **Why this is stronger than `UNIQUE (LOWER(email))`:**
  - Any direct SQL insert or buggy code path with uppercase letters (per `LOWER()`) or whitespace matched by `[[:space:]]` (such as ASCII spaces, tabs, or newlines) is **rejected at write time**, rather than stored as a duplicate variant.
  - Because service writes normalize before persistence and the DB constraint rejects non-lowercase/`[[:space:]]` values, `CONSTRAINT uq_users_email UNIQUE (email)` enforces uniqueness on the canonical stored value **and** serves direct `WHERE email = $1` lookups (with normalized `$1`) without functional-index expression mismatches.
  - No `citext` extension is required (consistent with the extension restriction).
- **Edge-case notes:**
  - PostgreSQL `[[:space:]]` and `LOWER()` depend on database locale/ctype; ensure UTF-8 collation/ctype is configured consistently, and confirm any Unicode/IDNA email policy during implementation.
  - Unnormalized lookup inputs from API clients are always normalized in the service layer before querying `users.email`.

---

## 5. Table Definitions

> **Column conventions:**
> - All PKs are `UUID` (`DEFAULT gen_random_uuid()`) unless noted otherwise.
> - All timestamps are `TIMESTAMPTZ` (UTC).
> - `NN` = `NOT NULL`.

### 5.1 `users`

Stores platform accounts, credentials, roles, and account lifecycle states.

| Column | Type | Null | Default | Notes / Constraints |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | NN | `gen_random_uuid()` | PK |
| `email` | `TEXT` | NN | — | Private; never exposed in public DTOs. DB guarantees non-empty, `LOWER()` lowercase, no POSIX `[[:space:]]` whitespace, and uniqueness: `CONSTRAINT uq_users_email UNIQUE (email)` + `CHECK (char_length(email) > 0 AND email = LOWER(email) AND email !~ '[[:space:]]')`. Trimming, Unicode whitespace, and control-character rejection are enforced by the service layer (Section 4.5; max length tracked in `D-LEN`). |
| `password_hash` | `TEXT` | NN | — | **Argon2id** (approved algorithm) opaque password hash string; never exposed in DTOs. `CHECK (char_length(btrim(password_hash)) > 0)`. Cost parameters remain configurable at implementation time. |
| `display_name` | `TEXT` | NN | — | Public-facing name/pseudonym. **No DB length `CHECK` implemented in Migration 2**; service/DB length limits deferred under `D-LEN`. |
| `role` | `TEXT` | NN | `'RESIDENT'` | `CHECK (role IN ('RESIDENT', 'MODERATOR', 'ADMIN'))`. Platform permission only, not municipal authority. |
| `account_status` | `TEXT` | NN | `'ACTIVE'` | `CHECK (account_status IN ('ACTIVE', 'SUSPENDED', 'DEACTIVATED'))`. |
| `preferred_language` | `TEXT` | NN | `'en'` | Flexible `TEXT` with default `'en'` (**no DB allowlist `CHECK` implemented in Migration 2**). Multilingual support is a product requirement with English (`en`), Afaan Oromo (`om`), and Amharic (`am`) as the initial planned application languages; additional languages may be considered later (`Q-12`). |
| `email_verified_at` | `TIMESTAMPTZ` | NULL | `NULL` | **Already implemented in Migration 2.** Tracks email verification timestamp (`Q-04` approved: email verification is required before normal authenticated platform actions). |
| `created_at` | `TIMESTAMPTZ` | NN | `NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | NN | `NOW()` | Maintained by `set_updated_at()` trigger. |

### 5.2 `auth_sessions` *(required future additive migration — NOT in the 8 existing migrations)*

**Approved `Q-03` architecture:** Server-side sessions using opaque, cryptographically random session tokens delivered via `HttpOnly` cookies (with environment-appropriate `Secure` and `SameSite` attributes) and CSRF protection. Only token hashes are stored in the database. Sessions must support expiration, rotation, and revocation (including on logout and account deletion/anonymization). Do **not** use Bearer JWT/refresh-token as the primary authentication model.

> **Implementation status:** `auth_sessions` does **not** exist yet in `backend/migrations/`. Add it via a future additive migration (`create_auth_sessions.sql`).

| Column | Type | Null | Default | Notes / Constraints |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | NN | `gen_random_uuid()` | PK |
| `user_id` | `UUID` | NN | — | FK → `users(id)` `ON DELETE CASCADE` |
| `token_hash` | `TEXT` | NN | — | `UNIQUE`, `CHECK (char_length(btrim(token_hash)) > 0)`. Hash of opaque server-side session token (exact hash construction/pepper configurable). **Never store raw tokens.** |
| `expires_at` | `TIMESTAMPTZ` | NN | — | `CHECK (expires_at > created_at)` |
| `revoked_at` | `TIMESTAMPTZ` | NULL | `NULL` | `CHECK (revoked_at IS NULL OR revoked_at >= created_at)`. Set on logout, rotation, suspension, or account anonymization (`Q-14`). |
| `replaced_by_session_id` | `UUID` | NULL | `NULL` | Self-FK → `auth_sessions(id)` `ON DELETE SET NULL`. `CHECK (replaced_by_session_id IS NULL OR replaced_by_session_id <> id)`. Supports session rotation tracking and reuse detection if enabled. |
| `user_agent` | `TEXT` | NULL | `NULL` | Optional truncated device info; evaluate retention/purge under `Q-14`. |
| `created_at` | `TIMESTAMPTZ` | NN | `NOW()` | Creation timestamp. |
| `last_used_at` | `TIMESTAMPTZ` | NULL | `NULL` | `CHECK (last_used_at IS NULL OR last_used_at >= created_at)`. Optional activity tracking. |

#### Configurable implementation parameters still open under `Q-03`

- Session lifetime (idle and absolute expiration TTLs).
- Cookie name and exact `Secure` / `SameSite` / `Domain` / `Path` values per environment.
- Session rotation triggers and reuse-detection policy (and whether `token_family_id` or `revoked_reason` is needed).
- Token-hash algorithm and secret/pepper configuration (e.g., SHA-256 vs HMAC-SHA-256).
- CSRF protection mechanism (e.g., synchronizer token or double-submit cookie) and header name.

#### Email verification token storage *(required future additive migration — `Q-04`)*

`users.email_verified_at` already exists in Migration 2, **but no verification token table exists yet**. Because `Q-04` is approved (single-use, expiring verification tokens; rate-limited verification and resend requests), a future additive migration must add secure token storage (storing **only token hashes**, `user_id` FK, `expires_at`, `used_at` / single-use enforcement, and `created_at`). Email delivery provider and configuration remain launch prerequisites.

### 5.3 `pin_categories`

Managed category lookup table supporting localization, deactivation without breaking historical pins, and type-category validation.

| Column | Type | Null | Default | Notes / Constraints |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | NN | `gen_random_uuid()` | PK |
| `pin_type` | `TEXT` | NN | — | `CHECK (pin_type IN ('PROBLEM', 'COMMUNITY_UPDATE', 'CULTURAL_PLACE'))`. |
| `code` | `TEXT` | NN | — | Machine-readable key, e.g., `ROAD_INFRASTRUCTURE`, `OTHER`. `UNIQUE (pin_type, code)`, `CHECK (char_length(btrim(code)) > 0)` *(exact naming format confirmed in `Q-12`)*. |
| `label_en` | `TEXT` | NN | — | English label; `CHECK (char_length(btrim(label_en)) > 0)` (confirm i18n column strategy in `Q-12`). |
| `label_om` | `TEXT` | NULL | `NULL` | Afaan Oromoo label; `CHECK (label_om IS NULL OR char_length(btrim(label_om)) > 0)` (nullable until translations validated). |
| `label_am` | `TEXT` | NULL | `NULL` | Amharic label; `CHECK (label_am IS NULL OR char_length(btrim(label_am)) > 0)` (nullable until translations validated). |
| `description` | `TEXT` | NULL | `NULL` | Optional guidance for submitters. |
| `is_active` | `BOOLEAN` | NN | `TRUE` | Inactive categories cannot be picked for new pins but remain valid on historical pins. |
| `sort_order` | `INTEGER` | NN | `0` | UI display order; `CHECK (sort_order >= 0)`. |
| `created_at` | `TIMESTAMPTZ` | NN | `NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | NN | `NOW()` | |

**Key unique constraint:** `UNIQUE (id, pin_type)` enables the composite FK on `pins(category_id, type)`.

*(Proposed example codes from `PRD.md` Section 8.1 — NOT finalized until local user validation: `ROAD_INFRASTRUCTURE`, `WATER_POWER`, `WASTE_SANITATION`, `STREETLIGHT`, `PUBLIC_SAFETY`, `OTHER`; `COMMUNITY_NEWS`, `PUBLIC_NOTICE`, `LOCAL_ALERT`, `EVENT`, `OTHER`; `HISTORICAL_SITE`, `CULTURAL_LANDMARK`, `MARKET`, `OTHER`.)*

### 5.4 `pins`

Unified geospatial table for all three pin types exposed via `/api/v1/pins`.

| Column | Type | Null | Default | Notes / Constraints |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | NN | `gen_random_uuid()` | PK |
| `author_id` | `UUID` | NN | — | FK → `users(id)` `ON DELETE RESTRICT` *(see Section 8.3 & `Q-14` for account deletion options)*. |
| `type` | `TEXT` | NN | — | `CHECK (type IN ('PROBLEM', 'COMMUNITY_UPDATE', 'CULTURAL_PLACE'))`. |
| `category_id` | `UUID` | NN | — | Part of composite FK `(category_id, type)` → `pin_categories(id, pin_type)` `ON DELETE RESTRICT`. |
| `title` | `TEXT` | NN | — | Required non-null `TEXT`. **No DB length `CHECK` implemented in Migration 5**; length limits deferred under `D-LEN`. |
| `description` | `TEXT` | NN | — | Required non-null `TEXT`. **No DB length `CHECK` implemented in Migration 5**; length limits deferred under `D-LEN`. |
| `location` | `geometry(Point, 4326)` | NN | — | PostGIS 2D WGS84 point (`SRID 4326`). `NOT ST_IsEmpty(location)`, valid lon `[-180, 180]` and lat `[-90, 90]` (see Section 7.2). |
| `neighborhood` | `TEXT` | NULL | `NULL` | Optional free-text/validated neighborhood or kebele label until `Q-02` defines pilot boundaries; `CHECK (neighborhood IS NULL OR char_length(btrim(neighborhood)) > 0)`. |
| `community_verification_state` | `TEXT` | NN | `'UNCONFIRMED'` | `CHECK (community_verification_state IN ('UNCONFIRMED', 'COMMUNITY_CONFIRMED'))`. Distinct from administrative status. |
| `administrative_status` | `TEXT` | NN | `'OPEN'` | Currently in applied Migration 5 (`chk_pins_administrative_status`): `CHECK (administrative_status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED'))` — **allows all four statuses for every pin type**. **Approved `D-STAT` rule (requires app-level validation + future additive DB constraint):** `PROBLEM` allows `OPEN`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED`; `COMMUNITY_UPDATE` and `CULTURAL_PLACE` allow only `OPEN`, `ARCHIVED`. Initialized to `'OPEN'` with its initial `pin_status_history` row in the same transaction; subsequent changes occur only via authorized workflow + `pin_status_history` + `audit_logs`. |
| `visibility` | `TEXT` | NN | `'PUBLIC'` | `CHECK (visibility IN ('PUBLIC', 'HIDDEN', 'REMOVED'))`. Separate from `administrative_status`. |
| `duplicate_of_pin_id` *(proposed future additive migration — NOT implemented)* | `UUID` | NULL | `NULL` | **NOT in Migration 5.** Recommended future addition under approved `D-DUP`: nullable self-FK → `pins(id)` `ON DELETE SET NULL` referencing the canonical pin, indexed, with `CHECK (duplicate_of_pin_id IS NULL OR duplicate_of_pin_id <> id)`. Preserves the original pin, authorship, confirmations, and audit history. *(Distinct from `flags.duplicate_candidate_pin_id`, which **is** implemented in Migration 7 and represents only a suspected duplicate on a flag.)* |
| `expires_at` | `TIMESTAMPTZ` | NULL | `NULL` | Optional expiry for time-sensitive `COMMUNITY_UPDATE` pins (`UPD-04`). Proposed constraint: `CHECK (expires_at IS NULL OR type = 'COMMUNITY_UPDATE')`. |
| `source_attribution` | `TEXT` | NULL | `NULL` | Provenance/attribution for curated `CULTURAL_PLACE` entries (`HER-02`, `HER-05`; confirm whether applicable to other types in `Q-16`). |
| `created_at` | `TIMESTAMPTZ` | NN | `NOW()` | Creation timestamp. |
| `updated_at` | `TIMESTAMPTZ` | NN | `NOW()` | Maintained by `set_updated_at()` trigger. |

**Key unique constraint:** `UNIQUE (id, type)` enables composite FKs from `heritage_contributions(pin_id, heritage_pin_type)` and `heritage_contributions(resulting_pin_id, heritage_pin_type)` to enforce `CULTURAL_PLACE` target compatibility at the database level (Section 5.11).

**Transactional creation invariant:** Creating a pin (`POST /pins`, `POST /updates`, or approved `NEW_PLACE` heritage creation) and inserting its initial `OPEN` row in `pin_status_history` (`old_status = NULL, new_status = 'OPEN', source = 'SYSTEM'`) must execute in **one database transaction** so every pin has a complete chronological history from creation (`PRD.md` Sections 6.2, 7.2 `PIN-06`, 7.3 `VER-05`, 8.2, and 9). For non-`PROBLEM` pins, confirm whether initial `OPEN` status-history rows are always written when resolving `D-STAT`.

*Note on `location` coordinates:* Never store a user's transient live GPS location — persist only the intentionally submitted pin coordinates (`PRD.md` Section 8.5).

### 5.5 `pin_photos`

Stores object-storage references and verified metadata for processed, EXIF-stripped images. Binary files are never stored in PostgreSQL.

| Column | Type | Null | Default | Notes / Constraints |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | NN | `gen_random_uuid()` | PK |
| `pin_id` | `UUID` | NN | — | FK → `pins(id)` `ON DELETE RESTRICT` *(pins are soft-removed via `visibility`, not hard-deleted)*. |
| `uploaded_by` | `UUID` | NN | — | FK → `users(id)` `ON DELETE RESTRICT` |
| `storage_provider` | `TEXT` | NN | — | Provider identifier (e.g., `'cloudinary'`, `'s3'`); `CHECK (char_length(btrim(storage_provider)) > 0)`. Avoids locking schema to `Q-11`. |
| `storage_key` | `TEXT` | NN | — | `UNIQUE (storage_provider, storage_key)`, `CHECK (char_length(btrim(storage_key)) > 0)`. Provider object key for main processed image. |
| `thumbnail_key` | `TEXT` | NULL | `NULL` | Object key for compressed thumbnail (low-bandwidth feeds); `CHECK (thumbnail_key IS NULL OR char_length(btrim(thumbnail_key)) > 0)`. Must also be EXIF-free before `exif_stripped = TRUE`. |
| `public_url` | `TEXT` | NULL | `NULL` | Optional cached delivery URL (nullable if signed/derived URLs are used); `CHECK (public_url IS NULL OR char_length(btrim(public_url)) > 0)`. See public exposure caveat below (`Q-11`). |
| `mime_type` | `TEXT` | NN | — | Server-verified MIME type; `CHECK (char_length(btrim(mime_type)) > 0)` (allowlist confirmed in `Q-11`). |
| `width` | `INTEGER` | NN | — | `CHECK (width > 0)` |
| `height` | `INTEGER` | NN | — | `CHECK (height > 0)` |
| `size_bytes` | `BIGINT` | NN | — | `CHECK (size_bytes > 0)` |
| `caption` | `TEXT` | NULL | `NULL` | Optional user caption (max length pending `D-LEN`). |
| `exif_stripped` | `BOOLEAN` | NN | `FALSE` | `TRUE` only after server-side EXIF stripping succeeds on **both** main image and any thumbnail. |
| `sort_order` | `INTEGER` | NN | `0` | Display ordering per pin; `CHECK (sort_order >= 0)`. |
| `deleted_at` | `TIMESTAMPTZ` | NULL | `NULL` | Soft-deletion timestamp (`CHECK (deleted_at IS NULL OR deleted_at >= created_at)`) so background cleanup can remove orphaned storage objects safely. |
| `created_at` | `TIMESTAMPTZ` | NN | `NOW()` | |

**Public media visibility rule (all three conditions required):** A photo (`pp`) may be exposed in any public API endpoint or public DTO **only** when joined to its parent pin (`p`) and **all three** predicates hold:
```sql
pp.exif_stripped = TRUE
AND pp.deleted_at IS NULL
AND p.visibility = 'PUBLIC'
```
- **Non-public / privileged access:** Moderators/admins reviewing `HIDDEN` or `REMOVED` pins in the Dashboard (or owners where permitted by policy) must pass explicit RBAC authorization; unstripped images (`exif_stripped = FALSE`) must **never** be exposed publicly under any circumstance and should not be uploaded to publicly readable object storage.
- **Object-storage alignment (`Q-11`, `Q-14`):** Filtering the SQL query does **not** revoke direct access to an already-public `public_url`. If a photo is soft-deleted or its parent pin changes to `HIDDEN`/`REMOVED`, the API must omit it immediately, and the media storage strategy chosen in `Q-11` (e.g., short-lived signed URLs, private bucket delivery, or object invalidation/removal upon deletion) must prevent leaking unstripped, deleted, or hidden-pin assets.

### 5.6 `pin_confirmations` *(applied in Migration 6)* & Proposed Verification-Round Model *(`D-EDIT-VERIFY` Option B — proposed design pending review, NOT implemented)*

**Current applied schema (Migration 6):** `pin_confirmations` currently stores `(id, pin_id, user_id, created_at)` with `UNIQUE (pin_id, user_id)` and `ON DELETE RESTRICT` on both FKs. That pin-wide uniqueness constraint **does not yet support** re-confirmation across verification rounds under approved **Option B (`D-EDIT-VERIFY`)**.

**Service-enforced invariants:**
- A user **cannot** confirm a pin they authored (`user_id <> pin.author_id`).
- A user may confirm a given pin only once **within a particular verification round** (currently enforced pin-wide by `UNIQUE (pin_id, user_id)` until the future additive round migration is approved and applied).
- Only **verified** (`email_verified_at IS NOT NULL`) and otherwise eligible resident accounts count (`Q-06`).
- **Approved quorum (`Q-06`):** `3` distinct eligible residents, kept **configurable** (env/config setting, never hardcoded in SQL).
- Only confirmations belonging to the **current verification round** count toward that round's quorum; prior-round confirmations never count toward a new round's quorum.
- Community verification state updates **transactionally** when the threshold is reached (locking the target `pins` row / current round as needed) and **must never** automatically change `pins.administrative_status` to `RESOLVED`.
- **Minor edits** (spelling, wording) keep the current round and existing confirmations.

#### Proposed future additive model: `pin_verification_rounds` *(pending review — NOT implemented)*

To implement **Option B (`D-EDIT-VERIFY`)** cleanly via a future **additive migration** (without altering the 8 applied migrations or deleting historical confirmation rows):

| Column | Type | Null | Default | Notes / Constraints (Proposed) |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | NN | `gen_random_uuid()` | PK |
| `pin_id` | `UUID` | NN | — | FK → `pins(id)` `ON DELETE RESTRICT`. |
| `round_number` | `INTEGER` | NN | — | Positive sequence per pin (`CHECK (round_number >= 1)`), `UNIQUE (pin_id, round_number)`. |
| `is_current` | `BOOLEAN` | NN | `TRUE` | Exactly one active round per pin via partial unique index: `CREATE UNIQUE INDEX uq_pin_verification_rounds_current ON pin_verification_rounds (pin_id) WHERE is_current = TRUE;` *(Alternative: `closed_at IS NULL` partial unique index; confirm preference during review.)* |
| `opened_by` | `UUID` | NULL | `NULL` | FK → `users(id)` `ON DELETE RESTRICT` (author, moderator, or `NULL` for system backfill). |
| `reason` | `TEXT` | NULL | `NULL` | Optional reason/event label (e.g., initial creation, material location/category/description edit). |
| `closed_at` | `TIMESTAMPTZ` | NULL | `NULL` | Set when superseded by a newer round (`CHECK ((is_current = TRUE AND closed_at IS NULL) OR (is_current = FALSE AND closed_at IS NOT NULL))`). |
| `created_at` | `TIMESTAMPTZ` | NN | `NOW()` | |

**Key structural & referential-integrity constraints (proposed):**
- **Same-pin confirmation integrity:** Add `UNIQUE (id, pin_id)` on `pin_verification_rounds`. On `pin_confirmations`, add `verification_round_id UUID NOT NULL` with a composite FK: `(verification_round_id, pin_id) REFERENCES pin_verification_rounds(id, pin_id) ON DELETE RESTRICT`. This prevents a confirmation row from pointing to a round that belongs to a different pin.
- **Per-round uniqueness:** Replace the current pin-wide `UNIQUE (pin_id, user_id)` constraint on `pin_confirmations` with `UNIQUE (verification_round_id, user_id)` so a resident can confirm **at most once per round**, while residents who confirmed in earlier rounds **may confirm again** in a new round.
- **Current round identification:** The partial unique index on `pin_verification_rounds (pin_id) WHERE is_current = TRUE` guarantees at most one current round per pin at the database level. Optionally, `pins` could also store a cached FK `current_verification_round_id` (evaluate trade-off between join simplicity and sync discipline during review).
- **Additive migration & backfill:** Existing pins receive an initial `round_number = 1, is_current = TRUE` row; existing `pin_confirmations` rows are backfilled with that round's `id` **without deleting any confirmation rows** before adding `NOT NULL` and switching the unique constraint to `(verification_round_id, user_id)`.
- **Transactional lifecycle:**
  1. **Pin creation:** Insert `pins` + initial `OPEN` `pin_status_history` + initial `pin_verification_rounds` (`round_number = 1, is_current = TRUE`) in **one transaction**.
  2. **Confirm pin:** Lock target pin / current round → verify verified eligible resident (`user_id <> pin.author_id`) → `INSERT INTO pin_confirmations (pin_id, verification_round_id, user_id)` for the current round → count distinct eligible confirmations **for that round only** → set `pins.community_verification_state = 'COMMUNITY_CONFIRMED'` if `count >= VERIFICATION_QUORUM` (never touching `administrative_status`).
  3. **Remove current-round confirmation (`DELETE /pins/:pinId/confirmations/me`):** Lock target pin / current round → delete the user's confirmation **in the current round** → recalculate distinct eligible confirmations **for that round only** → if `count < VERIFICATION_QUORUM` (default `3`, configurable), set `pins.community_verification_state = 'UNCONFIRMED'`; if `count >= VERIFICATION_QUORUM`, retain `COMMUNITY_CONFIRMED`. Historical confirmations from closed rounds never affect current state, removal never changes `pins.administrative_status`, and historical verification-round/audit records are preserved. *(Whether confirmations from closed rounds may be deleted remains an open policy question.)*
  4. **Material edit:** Lock target pin → mark current round `is_current = FALSE, closed_at = NOW()` → insert next round (`round_number = prev + 1, is_current = TRUE`) → reset `pins.community_verification_state = 'UNCONFIRMED'` → write `audit_logs` entry recording the material edit and new round — **preserving all prior rounds and confirmations intact**.
- **Audit & history:** Previous rounds and their confirmations remain queryable for auditing and never count toward a new round's quorum. *(Whether `pin_verification_rounds` should also carry append-only/restricted update policies beyond closing `is_current`/`closed_at` remains an open design question.)*

### 5.7 `pin_progress_feedback`

Tracks separate community progress feedback (`STILL_ACTIVE` / `APPEARS_RESOLVED`).

| Column | Type | Null | Default | Notes / Constraints |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | NN | `gen_random_uuid()` | PK |
| `pin_id` | `UUID` | NN | — | FK → `pins(id)` `ON DELETE RESTRICT` |
| `user_id` | `UUID` | NN | — | FK → `users(id)` `ON DELETE RESTRICT` |
| `feedback` | `TEXT` | NN | — | `CHECK (feedback IN ('STILL_ACTIVE', 'APPEARS_RESOLVED'))`. |
| `created_at` | `TIMESTAMPTZ` | NN | `NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | NN | `NOW()` | Updated on `PUT /pins/:pinId/progress-feedback` upsert. |

**Unique constraint:** `UNIQUE (pin_id, user_id)` (`PRD.md` Section 8.3).

**Critical rule:** Changes in `pin_progress_feedback` must **never** automatically update `pins.administrative_status` (`VER-04`, `D-06`).

*(Note: If full change-over-time history of an individual user toggling between `STILL_ACTIVE` and `APPEARS_RESOLVED` is required, record updates in `audit_logs` or add a dedicated `pin_progress_feedback_history` table in a later migration — tracked in Section 13.)*

### 5.8 `pin_status_history`

Immutable, append-only record of administrative status transitions displayed chronologically on public pin details (`VER-05`, `PIN-06`).

| Column | Type | Null | Default | Notes / Constraints |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | NN | `gen_random_uuid()` | PK |
| `pin_id` | `UUID` | NN | — | FK → `pins(id)` `ON DELETE RESTRICT` |
| `actor_id` | `UUID` | NULL | `NULL` | FK → `users(id)` `ON DELETE RESTRICT`. Nullable only when `source = 'SYSTEM'`. |
| `old_status` | `TEXT` | NULL | `NULL` | `CHECK (old_status IS NULL OR old_status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED'))`. `NULL` **only** on the pin's single initial `'OPEN'` creation row. |
| `new_status` | `TEXT` | NN | — | `CHECK (new_status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED'))`. Must equal `'OPEN'` when `old_status IS NULL`. |
| `source` | `TEXT` | NN | — | `CHECK (source IN ('MODERATOR', 'ADMIN', 'SYSTEM'))`. Clearly labels non-municipal origin. |
| `reason` | `TEXT` | NN | — | `CHECK (char_length(btrim(reason)) > 0)`. Mandatory reason (`D-08`). |
| `created_at` | `TIMESTAMPTZ` | NN | `NOW()` | Immutable timestamp (align with `pins.created_at` inside the creation transaction). |

**Explicit CHECK constraints and partial unique index:**
```sql
-- 1. Valid-value domain constraints
CHECK (old_status IS NULL OR old_status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED'))
CHECK (new_status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED'))
CHECK (source IN ('MODERATOR', 'ADMIN', 'SYSTEM'))
CHECK (char_length(btrim(reason)) > 0)

-- 2. Initial-status vs transition rule (prevents initial row jumping straight to IN_PROGRESS/RESOLVED/ARCHIVED or no-op transitions)
CHECK (
  (old_status IS NULL AND new_status = 'OPEN')
  OR (
    old_status IS NOT NULL
    AND old_status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED')
    AND old_status <> new_status
  )
)

-- 3. Actor attribution rule
CHECK (source = 'SYSTEM' OR actor_id IS NOT NULL)

-- 4. At most one initial status-history row per pin
CREATE UNIQUE INDEX uq_pin_status_history_initial
  ON pin_status_history (pin_id)
  WHERE old_status IS NULL;
```

**Valid row cases:**

| Case | `old_status` | `new_status` | `source` | `actor_id` |
| --- | --- | --- | --- | --- |
| Initial pin creation *(same transaction as `INSERT INTO pins`)* | `NULL` | `'OPEN'` | `'SYSTEM'` *(proposed — confirm in `D-HIST-INIT` so resident creation is not portrayed as an administrative action)* | `NULL` or creating user's ID *(confirm convention in `D-HIST-INIT`; never expose private IDs publicly)* |
| Authorized status change | Non-null valid status | Different valid status (`<> old_status`) | `'MODERATOR'` or `'ADMIN'` *(scope open in `Q-08`)* | Required (`NOT NULL`) |
| Automated system status change (e.g., `COMMUNITY_UPDATE` expiry → `'ARCHIVED'`) | Non-null valid status | Different valid status (`<> old_status`) | `'SYSTEM'` | `NULL` (or acting service/user if applicable) |

*(Open questions: whether `old_status IS NULL` should also enforce `source = 'SYSTEM'` in a DB `CHECK` and which transitions between `'OPEN'`, `'IN_PROGRESS'`, `'RESOLVED'`, and `'ARCHIVED'` are permitted remain unresolved in `D-HIST-INIT` and `D-STAT` — do not invent a transition state machine in SQL until approved.)*

**Append-only enforcement:** Protected by separate migration/owner vs runtime PostgreSQL roles (`SELECT`, `INSERT` only for runtime; no `UPDATE`, `DELETE`, or `TRUNCATE`) plus defense-in-depth `BEFORE UPDATE OR DELETE` / `BEFORE TRUNCATE` triggers — see Section 12.1.

*(Public API DTOs expose `source`, `old_status`, `new_status`, `reason`, `created_at`, and optionally public display name / role label — never private actor email or internal identifiers.)*

### 5.9 `flags`

Stores user reports/flags against pins and their moderation review state.

| Column | Type | Null | Default | Notes / Constraints |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | NN | `gen_random_uuid()` | PK |
| `pin_id` | `UUID` | NN | — | FK → `pins(id)` `ON DELETE RESTRICT` |
| `reporter_id` | `UUID` | NN | — | FK → `users(id)` `ON DELETE RESTRICT` |
| `reason` | `TEXT` | NN | — | **Provisionally approved (`Q-15`) and implemented in Migration 7:** `CHECK (reason IN ('DUPLICATE', 'MISINFORMATION', 'SPAM', 'HARASSMENT', 'PRIVACY_CONCERN', 'UNSAFE_CONTENT', 'OFF_TOPIC', 'OTHER'))`. |
| `details` | `TEXT` | NULL | `NULL` | Optional reporter explanation; `CHECK (details IS NULL OR char_length(btrim(details)) > 0)` *(service-level max length deferred under `D-LEN`)*. |
| `duplicate_candidate_pin_id` | `UUID` | NULL | `NULL` | Optional FK → `pins(id)` `ON DELETE SET NULL`. `CHECK (duplicate_candidate_pin_id IS NULL OR duplicate_candidate_pin_id <> pin_id)`. |
| `status` | `TEXT` | NN | `'OPEN'` | `CHECK (status IN ('OPEN', 'UNDER_REVIEW', 'DISMISSED', 'ACTIONED'))`. |
| `reviewed_by` | `UUID` | NULL | `NULL` | FK → `users(id)` `ON DELETE RESTRICT`. Required when `status IN ('DISMISSED', 'ACTIONED')`; `NULL` when `status = 'OPEN'`. |
| `reviewed_at` | `TIMESTAMPTZ` | NULL | `NULL` | `CHECK (reviewed_at IS NULL OR reviewed_at >= created_at)`. Set when moved to `DISMISSED` or `ACTIONED`. |
| `resolution_note` | `TEXT` | NULL | `NULL` | Moderator explanation (max length pending `D-LEN`). |
| `created_at` | `TIMESTAMPTZ` | NN | `NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | NN | `NOW()` | Maintained by `set_updated_at()` trigger. |

**Key partial unique index:**
```sql
CREATE UNIQUE INDEX uq_flags_active_pin_reporter
  ON flags (pin_id, reporter_id)
  WHERE status IN ('OPEN', 'UNDER_REVIEW');
```
Prevents duplicate open flags by the same user on the same pin while permitting a user to re-flag later if a pin changes after an earlier flag was resolved.

**CHECK constraints:**
```sql
CHECK (
  (status = 'OPEN' AND reviewed_by IS NULL AND reviewed_at IS NULL)
  OR status = 'UNDER_REVIEW'
  OR (status IN ('DISMISSED', 'ACTIONED') AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
)
CHECK (reviewed_at IS NULL OR reviewed_at >= created_at)
```

### 5.10 `audit_logs`

Platform-wide, append-only accountability trail for privileged and sensitive actions (`ADM-06`, `D-08`, `BACKEND_MODULE_INVENTORY.md` Section 4.7).

| Column | Type | Null | Default | Notes / Constraints |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | NN | `gen_random_uuid()` | PK |
| `actor_id` | `UUID` | NULL | `NULL` | FK → `users(id)` `ON DELETE RESTRICT` (`NULL` only for system-initiated actions). |
| `actor_role` | `TEXT` | NN | — | Snapshot of actor's role at action time: `CHECK (actor_role IN ('RESIDENT', 'MODERATOR', 'ADMIN', 'SYSTEM'))`. Preserves audit accuracy after later role changes. |
| `action` | `TEXT` | NN | — | Structured event code; `CHECK (char_length(btrim(action)) > 0)`. E.g., `PIN_STATUS_CHANGED`, `PIN_VISIBILITY_CHANGED`, `PIN_DUPLICATE_LINKED`, `PIN_UPDATED`, `FLAG_REVIEWED`, `USER_ROLE_CHANGED`, `USER_STATUS_CHANGED`, `HERITAGE_CONTRIBUTION_APPROVED`, `HERITAGE_CONTRIBUTION_REJECTED`, `CATEGORY_UPDATED`. |
| `entity_type` | `TEXT` | NN | — | Target resource; `CHECK (char_length(btrim(entity_type)) > 0)`. E.g., `pin`, `flag`, `user`, `pin_photo`, `heritage_contribution`, `pin_category`, `service_area_boundary`. |
| `entity_id` | `UUID` | NULL | `NULL` | Target entity UUID (no hard FK so audit rows remain valid even for deleted/ephemeral records). |
| `before_data` | `JSONB` | NULL | `NULL` | Redacted pre-change snapshot; `CHECK (before_data IS NULL OR jsonb_typeof(before_data) = 'object')` (no passwords, tokens, raw secrets, or unnecessary PII). |
| `after_data` | `JSONB` | NULL | `NULL` | Redacted post-change snapshot; `CHECK (after_data IS NULL OR jsonb_typeof(after_data) = 'object')`. |
| `reason` | `TEXT` | NULL | `NULL` | Mandatory at service layer for status/visibility/role/moderation actions. |
| `request_id` | `TEXT` | NULL | `NULL` | Optional correlation ID for tracing logs. |
| `created_at` | `TIMESTAMPTZ` | NN | `NOW()` | Immutable timestamp. |

**Actor/role consistency CHECK:**
```sql
CHECK (
  (actor_id IS NULL AND actor_role = 'SYSTEM')
  OR (actor_id IS NOT NULL AND actor_role IN ('RESIDENT', 'MODERATOR', 'ADMIN'))
)
```

**Append-only enforcement:** Privilege-only restrictions fail if the runtime backend role owns `audit_logs`. Enforceability requires **separating the migration/owner role from the runtime role** (`SELECT`, `INSERT` only for runtime; no `UPDATE`, `DELETE`, or `TRUNCATE`; revoke from `PUBLIC`), complemented by `BEFORE UPDATE OR DELETE` and `BEFORE TRUNCATE` triggers — see Section 12.1. Note: moderators receive limited read access in the API layer (`API_CONTRACT.md` Section 7); exact moderator filter scope is part of `Q-08`.

### 5.11 `heritage_contributions` (P1)

Supports both new cultural/historical place proposals (`NEW_PLACE`) and suggested corrections/additions to existing curated places (`CORRECTION` / `ADDITION`) (`HER-03`, `HER-04`, `HER-05`).

| Column | Type | Null | Default | Notes / Constraints |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | NN | `gen_random_uuid()` | PK |
| `heritage_pin_type` | `TEXT` | NN | `'CULTURAL_PLACE'` | Constant discriminator: `CHECK (heritage_pin_type = 'CULTURAL_PLACE')`. Enables DB-level composite FKs restricting `proposed_category_id`, `pin_id`, and `resulting_pin_id` to `CULTURAL_PLACE` records. *(Regular constrained column rather than generated column for universal PostgreSQL FK compatibility.)* |
| `pin_id` | `UUID` | NULL | `NULL` | Part of composite FK `(pin_id, heritage_pin_type)` → `pins(id, type)` `ON DELETE RESTRICT` (`MATCH SIMPLE`). Required for `CORRECTION`/`ADDITION`; `NULL` for `NEW_PLACE`. |
| `submitted_by` | `UUID` | NN | — | FK → `users(id)` `ON DELETE RESTRICT`. |
| `contribution_type` | `TEXT` | NN | — | `CHECK (contribution_type IN ('NEW_PLACE', 'CORRECTION', 'ADDITION'))`. |
| `proposed_title` | `TEXT` | NULL | `NULL` | Required (non-blank) for `NEW_PLACE`; optional for `CORRECTION`/`ADDITION` (length limits pending `D-LEN`). |
| `proposed_description` | `TEXT` | NULL | `NULL` | Required (non-blank) for `NEW_PLACE`; optional for `CORRECTION`/`ADDITION` (length limits pending `D-LEN`). |
| `proposed_category_id` | `UUID` | NULL | `NULL` | Part of composite FK `(proposed_category_id, heritage_pin_type)` → `pin_categories(id, pin_type)` `ON DELETE RESTRICT` (`MATCH SIMPLE`). Guarantees any non-null category belongs to `CULTURAL_PLACE` at the database level. |
| `proposed_location` | `geometry(Point, 4326)` | NULL | `NULL` | Required for `NEW_PLACE`; optional for location corrections. Validated with same SRID/non-empty/bounds `CHECK` as `pins.location` when `NOT NULL` (Section 7.2). |
| `proposed_neighborhood` | `TEXT` | NULL | `NULL` | Optional neighborhood/kebele text; `CHECK (proposed_neighborhood IS NULL OR char_length(btrim(proposed_neighborhood)) > 0)`. |
| `source_attribution` | `TEXT` | NULL | `NULL` | Source reference/provenance (`HER-05`, `Q-16`). |
| `status` | `TEXT` | NN | `'PENDING'` | `CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED'))`. |
| `reviewed_by` | `UUID` | NULL | `NULL` | FK → `users(id)` `ON DELETE RESTRICT`. |
| `reviewed_at` | `TIMESTAMPTZ` | NULL | `NULL` | `CHECK (reviewed_at IS NULL OR reviewed_at >= created_at)`. Set when approved/rejected. |
| `review_note` | `TEXT` | NULL | `NULL` | Optional note/rejection reason (max length pending `D-LEN`). |
| `resulting_pin_id` | `UUID` | NULL | `NULL` | Part of composite FK `(resulting_pin_id, heritage_pin_type)` → `pins(id, type)` `ON DELETE SET NULL (resulting_pin_id)` *(PostgreSQL 15+ column-list `SET NULL` preserves `NOT NULL` `heritage_pin_type`)*. Required (`NOT NULL`) when `contribution_type = 'NEW_PLACE'` and `status = 'APPROVED'`; must be `NULL` in all other combinations. |
| `created_at` | `TIMESTAMPTZ` | NN | `NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | NN | `NOW()` | Maintained by `set_updated_at()` trigger. |

**CHECK constraints:**
- `CULTURAL_PLACE` discriminator: `CHECK (heritage_pin_type = 'CULTURAL_PLACE')`
- `NEW_PLACE` completeness & `CORRECTION`/`ADDITION` target:
  ```sql
  CHECK (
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
  )
  ```
- Review completeness:
  ```sql
  CHECK (
    (status = 'PENDING' AND reviewed_by IS NULL AND reviewed_at IS NULL)
    OR (status IN ('APPROVED', 'REJECTED') AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
  )
  CHECK (reviewed_at IS NULL OR reviewed_at >= created_at)
  ```
- Resulting pin consistency (**bidirectional**):
  ```sql
  CHECK (
    (contribution_type = 'NEW_PLACE' AND status = 'APPROVED' AND resulting_pin_id IS NOT NULL)
    OR (
      (contribution_type <> 'NEW_PLACE' OR status <> 'APPROVED')
      AND resulting_pin_id IS NULL
    )
  )
  ```
  | Contribution type & status | `resulting_pin_id` |
  | --- | --- |
  | `NEW_PLACE` + `APPROVED` | Required (`NOT NULL`) |
  | `NEW_PLACE` + `PENDING` | Must be `NULL` |
  | `NEW_PLACE` + `REJECTED` | Must be `NULL` |
  | `CORRECTION` + any permitted status | Must be `NULL` |
  | `ADDITION` + any permitted status | Must be `NULL` |
- Coordinate validity on `proposed_location` when non-null (Section 7.2).

**Composite FK & delete interaction note:** Because PostgreSQL defaults to `MATCH SIMPLE`, rows with `proposed_category_id IS NULL` (allowed for `CORRECTION`/`ADDITION` without a category change) skip the category FK check, while **every** non-null `proposed_category_id` — whether on `NEW_PLACE`, `CORRECTION`, or `ADDITION` — must reference a `pin_categories` row with `pin_type = 'CULTURAL_PLACE'`. The same `MATCH SIMPLE` pattern guarantees `pin_id` and `resulting_pin_id` reference `CULTURAL_PLACE` pins. Note that if a referenced `resulting_pin_id` pin on an `APPROVED` `NEW_PLACE` row were ever hard-deleted, `ON DELETE SET NULL (resulting_pin_id)` would be blocked by the bidirectional `CHECK` constraint above (requiring explicit resolution first); this is consistent with pins using soft removal (`visibility = 'REMOVED'`) rather than hard deletion. Category active status (`pin_categories.is_active = TRUE`) for new proposals remains a service-level invariant.

**Service-level invariants:** For `CORRECTION`/`ADDITION`, require at least one proposed field (`proposed_title`, `proposed_description`, `proposed_category_id`, `proposed_location`, `proposed_neighborhood`, or `source_attribution`) to be non-null; approving a `NEW_PLACE` creates the `pins` row, its initial `OPEN` `pin_status_history` row, updates `heritage_contributions`, and writes `audit_logs` in **one database transaction**.

### 5.12 `notifications` (P1 — confirm priority in `Q-13`)

In-app notification center records (`NOT-01`, `NOT-02`, `API_CONTRACT.md` Section 9).

| Column | Type | Null | Default | Notes / Constraints |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | NN | `gen_random_uuid()` | PK |
| `user_id` | `UUID` | NN | — | FK → `users(id)` `ON DELETE CASCADE` (recipient). |
| `type` | `TEXT` | NN | — | Event type code; `CHECK (char_length(btrim(type)) > 0)` (exact taxonomy open in `Q-13`, e.g., `PIN_CONFIRMED`, `PIN_STATUS_CHANGED`, `PIN_VISIBILITY_CHANGED`, `FLAG_RESOLVED`, `HERITAGE_REVIEWED`). |
| `entity_type` | `TEXT` | NULL | `NULL` | Optional link target type (`pin`, `flag`, `heritage_contribution`). Paired with `entity_id`: `CHECK ((entity_type IS NULL) = (entity_id IS NULL))`. |
| `entity_id` | `UUID` | NULL | `NULL` | Optional link target UUID (must be non-null iff `entity_type` is non-null). |
| `title` | `TEXT` | NN | — | Short notification heading; `CHECK (char_length(btrim(title)) > 0)`. |
| `body` | `TEXT` | NN | — | User-facing message; `CHECK (char_length(btrim(body)) > 0)` (no private actor/internal data). |
| `payload` | `JSONB` | NN | `'{}'::jsonb` | Structured metadata for localization/deep links on clients; `CHECK (jsonb_typeof(payload) = 'object')`. |
| `read_at` | `TIMESTAMPTZ` | NULL | `NULL` | `NULL` = unread; timestamp = read (`CHECK (read_at IS NULL OR read_at >= created_at)`). |
| `created_at` | `TIMESTAMPTZ` | NN | `NOW()` | |

### 5.13 `service_area_boundaries` (Conditional P0 infrastructure — awaiting `Q-01`)

Stores approved, versioned PostGIS polygons so strict geofencing does **not** hardcode unvalidated coordinates in SQL or application source.

| Column | Type | Null | Default | Notes / Constraints |
| --- | --- | --- | --- | --- |
| `id` | `UUID` | NN | `gen_random_uuid()` | PK |
| `name` | `TEXT` | NN | — | Human-readable boundary name; `CHECK (char_length(btrim(name)) > 0)`. |
| `boundary_type` | `TEXT` | NN | — | `CHECK (boundary_type IN ('SERVICE_AREA', 'PILOT_ZONE', 'NEIGHBORHOOD'))`. |
| `geom` | `geometry(MultiPolygon, 4326)` | NN | — | Validated WGS84 multipolygon (`ST_SRID(geom) = 4326`, `NOT ST_IsEmpty(geom)`, `ST_IsValid(geom)`). |
| `source_name` | `TEXT` | NN | — | Authoritative dataset/source name; `CHECK (char_length(btrim(source_name)) > 0)`. |
| `source_attribution` | `TEXT` | NULL | `NULL` | Provenance/license reference. |
| `version_label` | `TEXT` | NN | — | Version identifier for boundary updates; `CHECK (char_length(btrim(version_label)) > 0)`. |
| `is_active` | `BOOLEAN` | NN | `FALSE` | Only activated after team/mentor validation (`Q-01`). |
| `validated_by` | `UUID` | NULL | `NULL` | FK → `users(id)` `ON DELETE RESTRICT`. Required when `is_active = TRUE`. |
| `validated_at` | `TIMESTAMPTZ` | NULL | `NULL` | Required when `is_active = TRUE`; paired with `validated_by`. |
| `created_at` | `TIMESTAMPTZ` | NN | `NOW()` | |

**Additional constraints:**
- `CHECK ((validated_by IS NULL) = (validated_at IS NULL))`
- `CHECK (NOT is_active OR (validated_by IS NOT NULL AND validated_at IS NOT NULL))`
- Recommended uniqueness: `UNIQUE (boundary_type, name, version_label)`

**Key partial unique index:**
```sql
CREATE UNIQUE INDEX uq_active_service_area_boundary
  ON service_area_boundaries (boundary_type)
  WHERE boundary_type = 'SERVICE_AREA' AND is_active = TRUE;
```

> **No fabricated geometry:** This table ships **empty** until an authoritative Jimma City boundary polygon is sourced, verified, and approved (`Q-01`, `Q-02`).

---

## 6. ER Diagram

*(Task 2 infrastructure table `schema_migrations` is omitted because it has no foreign keys to application tables.)*

```mermaid
erDiagram
    users ||--o{ auth_sessions : "has"
    users ||--o{ pins : "authors"
    users ||--o{ pin_photos : "uploads"
    users ||--o{ pin_confirmations : "confirms"
    users ||--o{ pin_progress_feedback : "submits"
    users |o--o{ pin_status_history : "actors"
    users ||--o{ flags : "reports"
    users |o--o{ flags : "reviews"
    users ||--o{ heritage_contributions : "submits"
    users |o--o{ heritage_contributions : "reviews"
    users ||--o{ notifications : "receives"
    users |o--o{ audit_logs : "performs"
    users |o--o{ service_area_boundaries : "validates"

    pin_categories ||--o{ pins : "categorizes"
    pin_categories |o--o{ heritage_contributions : "proposed_category"

    pins |o--o{ pins : "duplicate_of"
    pins ||--o{ pin_photos : "has"
    pins ||--o{ pin_confirmations : "receives"
    pins ||--o{ pin_progress_feedback : "receives"
    pins ||--o{ pin_status_history : "tracks"
    pins ||--o{ flags : "flagged_by"
    pins |o--o{ flags : "duplicate_candidate"
    pins |o--o{ heritage_contributions : "target_place"
    pins |o--o{ heritage_contributions : "resulting_pin"

    auth_sessions |o--o{ auth_sessions : "replaces"

    users {
        uuid id PK
        text email UK
        text password_hash
        text display_name
        text role
        text account_status
        text preferred_language
        timestamptz email_verified_at
        timestamptz created_at
        timestamptz updated_at
    }

    auth_sessions {
        uuid id PK
        uuid user_id FK
        text token_hash UK
        timestamptz expires_at
        timestamptz revoked_at
        uuid replaced_by_session_id FK
        text user_agent
        timestamptz created_at
        timestamptz last_used_at
    }

    pin_categories {
        uuid id PK
        text pin_type
        text code
        text label_en
        text label_om
        text label_am
        text description
        boolean is_active
        integer sort_order
        timestamptz created_at
        timestamptz updated_at
    }

    pins {
        uuid id PK
        uuid author_id FK
        text type
        uuid category_id FK
        text title
        text description
        geometry location
        text neighborhood
        text community_verification_state
        text administrative_status
        text visibility
        timestamptz expires_at
        text source_attribution
        timestamptz created_at
        timestamptz updated_at
    }

    pin_photos {
        uuid id PK
        uuid pin_id FK
        uuid uploaded_by FK
        text storage_provider
        text storage_key
        text thumbnail_key
        text public_url
        text mime_type
        integer width
        integer height
        bigint size_bytes
        text caption
        boolean exif_stripped
        integer sort_order
        timestamptz deleted_at
        timestamptz created_at
    }

    pin_confirmations {
        uuid id PK
        uuid pin_id FK
        uuid user_id FK
        timestamptz created_at
    }

    pin_progress_feedback {
        uuid id PK
        uuid pin_id FK
        uuid user_id FK
        text feedback
        timestamptz created_at
        timestamptz updated_at
    }

    pin_status_history {
        uuid id PK
        uuid pin_id FK
        uuid actor_id FK
        text old_status
        text new_status
        text source
        text reason
        timestamptz created_at
    }

    flags {
        uuid id PK
        uuid pin_id FK
        uuid reporter_id FK
        text reason
        text details
        uuid duplicate_candidate_pin_id FK
        text status
        uuid reviewed_by FK
        timestamptz reviewed_at
        text resolution_note
        timestamptz created_at
        timestamptz updated_at
    }

    heritage_contributions {
        uuid id PK
        text heritage_pin_type
        uuid pin_id FK
        uuid submitted_by FK
        text contribution_type
        text proposed_title
        text proposed_description
        uuid proposed_category_id FK
        geometry proposed_location
        text proposed_neighborhood
        text source_attribution
        text status
        uuid reviewed_by FK
        timestamptz reviewed_at
        text review_note
        uuid resulting_pin_id FK
        timestamptz created_at
        timestamptz updated_at
    }

    notifications {
        uuid id PK
        uuid user_id FK
        text type
        text entity_type
        uuid entity_id
        text title
        text body
        jsonb payload
        timestamptz read_at
        timestamptz created_at
    }

    audit_logs {
        uuid id PK
        uuid actor_id FK
        text actor_role
        text action
        text entity_type
        uuid entity_id
        jsonb before_data
        jsonb after_data
        text reason
        text request_id
        timestamptz created_at
    }

    service_area_boundaries {
        uuid id PK
        text name
        text boundary_type
        geometry geom
        text source_name
        text source_attribution
        text version_label
        boolean is_active
        uuid validated_by FK
        timestamptz validated_at
        timestamptz created_at
    }
```

---

## 7. PostGIS Geometry and Spatial Indexing Strategy

### 7.1 `geometry(Point, 4326)` vs `geography(Point, 4326)`

| Criterion | `geometry(Point, 4326)` *(Recommended)* | `geography(Point, 4326)` |
| --- | --- | --- |
| SRID / Datum | WGS84 (`EPSG:4326`) — matches GPS, GeoJSON, Leaflet | WGS84 (`EPSG:4326`) |
| `ST_Contains` / `ST_Covers` against boundary polygon | Native and fast | `ST_Contains` unsupported directly; requires cast |
| Map viewport bbox (`&& ST_MakeEnvelope(...)`) | Native GiST index support, very fast | Requires casting or slower spherical checks |
| Meter-accurate nearby radius (`GET /pins/nearby`) | Accurate via `ST_DWithin(location::geography, pt::geography, $radius)` | Native |
| Local Jimma City scale (~10–20 km span) | Negligible distortion with `::geography` distance calls | Negligible advantage for bbox queries |

**Recommendation:** Store `pins.location` (and `heritage_contributions.proposed_location`) as **`geometry(Point, 4326)`**, and `service_area_boundaries.geom` as **`geometry(MultiPolygon, 4326)`**.

### 7.2 Coordinate validity constraints (illustrative SQL)

```sql
-- On pins.location (geometry(Point, 4326) enforces 2D POINT with SRID 4326;
-- BETWEEN also evaluates false for NaN and +/-Infinity)
CHECK (
  ST_SRID(location) = 4326
  AND NOT ST_IsEmpty(location)
  AND ST_X(location) BETWEEN -180 AND 180
  AND ST_Y(location) BETWEEN -90 AND 90
)

-- On heritage_contributions.proposed_location (same rule whenever non-null)
CHECK (
  proposed_location IS NULL
  OR (
    ST_SRID(proposed_location) = 4326
    AND NOT ST_IsEmpty(proposed_location)
    AND ST_X(proposed_location) BETWEEN -180 AND 180
    AND ST_Y(proposed_location) BETWEEN -90 AND 90
  )
)

-- On service_area_boundaries.geom
CHECK (
  ST_SRID(geom) = 4326
  AND NOT ST_IsEmpty(geom)
  AND ST_IsValid(geom)
)
```

*(Coordinate order note: PostGIS `ST_MakePoint(longitude, latitude)` takes **X = longitude, Y = latitude** — never reversed!)*

### 7.3 Spatial query patterns

1. **Map viewport query (`GET /pins?west=&south=&east=&north=`):**
   ```sql
   SELECT ...
   FROM pins
   WHERE visibility = 'PUBLIC'
     AND location && ST_MakeEnvelope($1, $2, $3, $4, 4326)
   ORDER BY created_at DESC, id DESC
   LIMIT $5;
   ```
   Uses `idx_pins_location_public_gist` (partial GiST index) for the viewport bounding-box filter; sorting the viewport subset by `(created_at DESC, id DESC)` happens in memory after the spatial filter.

2. **Nearby / duplicate-candidate query (`GET /pins/nearby`):**
   ```sql
   SELECT id, title, type, administrative_status,
          ST_Distance(location::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) AS distance_meters
   FROM pins
   WHERE visibility = 'PUBLIC'
     AND type = 'PROBLEM'
     AND administrative_status <> 'ARCHIVED'
     AND ST_DWithin(
           location::geography,
           ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
           $3 -- configurable DUPLICATE_RADIUS_METERS; NOT hardcoded!
         )
   ORDER BY distance_meters ASC
   LIMIT $4;
   ```
   If nearby traffic grows, add a functional GiST index on `(location::geography)` matching the predicate (`visibility = 'PUBLIC' AND type = 'PROBLEM' AND administrative_status <> 'ARCHIVED'` for duplicate checks, or `visibility = 'PUBLIC'` if `GET /pins/nearby` also serves non-problem pin types).

3. **Service-area geofence validation (`POST /pins`, `PATCH /pins/:pinId`):**
   ```sql
   SELECT EXISTS (
     SELECT 1
     FROM service_area_boundaries
     WHERE boundary_type = 'SERVICE_AREA'
       AND is_active = TRUE
       AND ST_Covers(geom, ST_SetSRID(ST_MakePoint($1, $2), 4326))
   ) AS inside_area;
   ```
   `ST_Covers` includes points exactly on the boundary edge (unlike `ST_Contains`). If no active boundary exists yet, the backend must follow an explicit startup/config policy (fail closed with clear error or dev-only bypass — never silently fabricate a bounding box).

---

## 8. Constraints, Referential Integrity, and Deletion Policy

### 8.1 Key integrity constraints

| Table | Constraint | Purpose |
| --- | --- | --- |
| `users` | `CONSTRAINT uq_users_email UNIQUE (email)` + `CHECK (char_length(email) > 0 AND email = LOWER(email) AND email !~ '[[:space:]]')` | DB guarantees non-empty, `LOWER()` lowercase, no POSIX `[[:space:]]` whitespace, and unique email without `citext`; trimming, Unicode whitespace, and control-character rejection are service-layer guarantees (Section 4.5). |
| `users` | `CHECK (char_length(btrim(password_hash)) > 0)` | Prevent empty credential hashes. |
| `auth_sessions` | `UNIQUE (token_hash)`, non-empty `token_hash`, `CHECK (expires_at > created_at)`, `CHECK (replaced_by_session_id IS NULL OR replaced_by_session_id <> id)`, `revoked_at`/`last_used_at >= created_at` | Prevent duplicate, self-looping, or chronologically invalid session records. |
| `pin_categories` | `UNIQUE (pin_type, code)`, `UNIQUE (id, pin_type)`, non-empty `code`/`label_en` and nullable `label_om`/`label_am`, `sort_order >= 0` | Prevent duplicate/blank categories; enable composite FKs. |
| `pins` | `UNIQUE (id, type)` | Enable composite FKs from `heritage_contributions` enforcing `CULTURAL_PLACE` targets. |
| `pins` | `FOREIGN KEY (category_id, type) REFERENCES pin_categories(id, pin_type)` | Guarantee category matches pin's top-level type at DB level. |
| `pins` | `CHECK (duplicate_of_pin_id IS NULL OR duplicate_of_pin_id <> id)` *(deferred — not implemented in Migration 5)* | Proposed guard against self-referential duplicate loop pending `D-DUP`. |
| `pins` | Proposed `CHECK (expires_at IS NULL OR type = 'COMMUNITY_UPDATE')`, non-blank `neighborhood` | Keep expiry scoped to updates (`UPD-04`); prevent blank neighborhood strings. |
| `pin_photos` | `UNIQUE (storage_provider, storage_key)`, non-empty `storage_provider`/`storage_key`/`mime_type`/optional keys, positive dimensions/size, `sort_order >= 0`, `deleted_at >= created_at` | Prevent duplicate storage references and corrupt metadata. |
| `pin_confirmations` | `UNIQUE (pin_id, user_id)` | Enforce at most one active confirmation per user per pin (`VER-02`). |
| `pin_progress_feedback` | `UNIQUE (pin_id, user_id)` | Enforce at most one active progress feedback per user per pin (`VER-03`). |
| `pin_status_history` | Explicit `old_status`/`new_status` domain `CHECK`s, initial-status/transition `CHECK` (`old_status IS NULL AND new_status = 'OPEN'`, or non-null `old_status <> new_status`), `CHECK (source = 'SYSTEM' OR actor_id IS NOT NULL)`, non-empty `reason`, partial `UNIQUE (pin_id) WHERE old_status IS NULL` | Guarantee valid status domains, single initial `'OPEN'` row, no no-op transitions, and mandatory attribution/reason (`D-08`). |
| `flags` | Partial `UNIQUE (pin_id, reporter_id) WHERE status IN ('OPEN', 'UNDER_REVIEW')`, `duplicate_candidate_pin_id <> pin_id`, non-blank optional `details` | Stop duplicate active flags while allowing future re-flagging after resolution. |
| `flags` | Review metadata completeness CHECK (`OPEN` has null reviewer/timestamp; `DISMISSED`/`ACTIONED` require both; `reviewed_at >= created_at`) | Enforce consistent moderation review lifecycle. |
| `audit_logs` | `CHECK` on `actor_role`, `(actor_id, actor_role)` pairing CHECK, non-empty `action`/`entity_type`, JSON object checks on `before_data`/`after_data` | Guarantee coherent actor snapshots and structured audit payloads. |
| `heritage_contributions` | `heritage_pin_type = 'CULTURAL_PLACE'` + composite FKs for `proposed_category_id`, `pin_id`, and `resulting_pin_id` (`ON DELETE SET NULL (resulting_pin_id)`) | Guarantee `CULTURAL_PLACE` category and target-pin compatibility at the DB level. |
| `heritage_contributions` | Conditional `CHECK` on `contribution_type` (non-blank `NEW_PLACE` fields), `PENDING`/review completeness `CHECK`, bidirectional `resulting_pin_id` `CHECK` (`NOT NULL` iff `NEW_PLACE` + `APPROVED`, `NULL` for all other combinations), `reviewed_at >= created_at`, `proposed_location` bounds `CHECK` | Guarantee valid proposal, coordinate, resulting-pin, and review states. |
| `notifications` | Non-empty `type`/`title`/`body`, `jsonb_typeof(payload) = 'object'`, `(entity_type IS NULL) = (entity_id IS NULL)`, `read_at >= created_at` | Prevent malformed notifications and half-populated entity links. |
| `service_area_boundaries` | Non-empty `name`/`source_name`/`version_label`, `(validated_by IS NULL) = (validated_at IS NULL)`, `NOT is_active OR (validated_by IS NOT NULL AND validated_at IS NOT NULL)`, partial `UNIQUE (boundary_type) WHERE boundary_type = 'SERVICE_AREA' AND is_active = TRUE`, recommended `UNIQUE (boundary_type, name, version_label)` | Prevent unvalidated or duplicate active citywide geofence polygons. |

### 8.2 Rules enforced in application service transactions (not single-row CHECKs)

#### Service-level invariants

- **Email normalization & validation (broader than DB `CHECK`):** Using one shared helper before every lookup or write, trim surrounding whitespace (ASCII and Unicode), convert to lowercase (locale-independent), reject empty addresses, reject internal whitespace (including Unicode whitespace), reject control characters, and validate email syntax/length (`D-LEN`). The DB `CHECK` adds defense-in-depth for non-empty, `LOWER()`, and POSIX `[[:space:]]` only (Section 4.5).
- **No self-confirmation:** `pin_confirmations.user_id <> pins.author_id` (enforced inside transaction while locking `pins` row if needed).
- **Eligible pin types for participation:** Confirm which pin types allow confirmations, progress feedback, and `IN_PROGRESS`/`RESOLVED` status transitions (pending `D-STAT`; enforce in services rather than hardcoding unapproved DB restrictions).
- **Community verification quorum:** **Approved at `3` distinct eligible residents (`Q-06`)**, kept configurable via env/config (`VERIFICATION_QUORUM`) and never hardcoded in a SQL trigger/constraint. Reaching quorum must never set `administrative_status = 'RESOLVED'`.
- **Material edit re-verification (`D-EDIT-VERIFY` Option B):** Material edits (location, category, or substantially changed description) close the current verification round, open a new round, and reset `pins.community_verification_state` to `'UNCONFIRMED'` **without deleting prior rounds or `pin_confirmations` rows**. Only current-round confirmations count toward the configurable quorum of `3`; previous-round confirmers may confirm again once per new round. Exact rule for "substantial" description changes remains an open implementation detail.
- **Type-specific administrative status (`D-STAT`):** Enforce `PROBLEM` (`OPEN`/`IN_PROGRESS`/`RESOLVED`/`ARCHIVED`) and `COMMUNITY_UPDATE`/`CULTURAL_PLACE` (`OPEN`/`ARCHIVED`) at the service layer and via a future additive DB `CHECK` constraint on `pins` (not yet in Migration 5).
- **Duplicate detection radius & time window:** `DUPLICATE_RADIUS_METERS` is configurable (`D-DUP`); no numerical radius is approved and nothing is hardcoded in SQL. Never auto-reject or auto-merge duplicate candidates.
- **Community feedback isolation:** `PUT /pins/:pinId/progress-feedback` writes only to `pin_progress_feedback` (never `pins.administrative_status`).
- **Category active check:** Reject new pins and new heritage proposals targeting `pin_categories.is_active = FALSE` while allowing existing pins to keep historical categories.
- **Non-empty heritage correction/addition:** For `CORRECTION`/`ADDITION`, require at least one proposed field or `source_attribution`.
- **Multi-hop duplicate chain flattening *(deferred with `D-DUP`)*:** If a single-link `duplicate_of_pin_id` workflow is approved later, moderators should avoid circular chains (`A → B → A`).
- **Public media visibility gate:** Public API queries and DTOs may expose a `pin_photos` row (`pp`) **only** when joined to its parent pin (`p`) with `pp.exif_stripped = TRUE AND pp.deleted_at IS NULL AND p.visibility = 'PUBLIC'` (Section 5.5).
- **Allowed administrative status transition graph:** Once confirmed (`D-STAT`/`D-HIST-INIT`), enforce permitted transitions (e.g., whether `ARCHIVED`/`RESOLVED` can reopen) in the service layer.

#### Transactional write invariants (must execute atomically in one DB transaction)

| Operation | Writes required in the same database transaction |
| --- | --- |
| **Create pin** (`POST /pins`, `POST /updates`) | `INSERT INTO pins` (`administrative_status = 'OPEN'`) **+** `INSERT INTO pin_status_history` (`old_status = NULL`, `new_status = 'OPEN'`, `source = 'SYSTEM'`, agreed non-empty `reason`; confirm non-`PROBLEM` applicability in `D-STAT`). |
| **Change administrative status** (`PATCH /admin/pins/:pinId/status`) | Verify role (`Q-08`) → `UPDATE pins.administrative_status` **+** `INSERT INTO pin_status_history` (`old_status`, `new_status`, `source`, `actor_id`, `reason`) **+** `INSERT INTO audit_logs`. |
| **Confirm report** (`POST /pins/:pinId/confirmations`) | Lock target `pins` row → verify `user_id <> author_id` → `INSERT INTO pin_confirmations` → recount distinct confirmations against configured `VERIFICATION_QUORUM` → update `pins.community_verification_state` if threshold crossed. |
| **Change visibility / link duplicate** (`PATCH /admin/pins/:pinId/visibility`, future link endpoint) | `UPDATE pins` **+** `INSERT INTO audit_logs` (with redacted `before_data`/`after_data`, `actor_id`, `actor_role`, `reason`). |
| **Review flag** (`PATCH /admin/flags/:flagId`) | `UPDATE flags` (`status`, `reviewed_by`, `reviewed_at`, `resolution_note`) **+** any coupled pin visibility/duplicate update **+** `INSERT INTO audit_logs`. |
| **Approve `NEW_PLACE` heritage contribution** (`PATCH /admin/heritage/contributions/:id`) | `INSERT INTO pins` (`type = 'CULTURAL_PLACE'`, `administrative_status = 'OPEN'`) **+** initial `INSERT INTO pin_status_history` (`old_status = NULL, new_status = 'OPEN', source = 'SYSTEM'`) **+** `UPDATE heritage_contributions` (`status = 'APPROVED'`, `resulting_pin_id`, `reviewed_by`, `reviewed_at`) **+** `INSERT INTO audit_logs`. |

### 8.3 Referential integrity and deletion behavior (all foreign keys)

| Foreign key relationship | `ON DELETE` | Rationale |
| --- | --- | --- |
| `auth_sessions.user_id → users(id)` | `CASCADE` | Sessions are meaningless without their owning user. |
| `auth_sessions.replaced_by_session_id → auth_sessions(id)` | `SET NULL` | Avoid blocking cleanup of expired sessions. |
| `notifications.user_id → users(id)` | `CASCADE` | Personal inbox entries belong solely to the recipient. |
| `pins.author_id → users(id)` | `RESTRICT` | Preserves community record integrity and history; accounts use `account_status = 'DEACTIVATED'` unless `Q-14` mandates anonymization/hard deletion. |
| `pins.(category_id, type) → pin_categories(id, pin_type)` | `RESTRICT` | Prevents deleting categories referenced by existing pins; use `is_active = FALSE` instead. |
| `pins.duplicate_of_pin_id → pins(id)` *(deferred — not implemented in Migration 5)* | `SET NULL` *(proposed)* | Deferred pending `D-DUP`; distinct from implemented `flags.duplicate_candidate_pin_id → pins(id)`. |
| `pin_photos.pin_id → pins(id)` | `RESTRICT` | Content removal uses `visibility = 'REMOVED'` (soft removal), preserving history. |
| `pin_photos.uploaded_by → users(id)` | `RESTRICT` | Preserves media uploader provenance (`Q-14` governs anonymization). |
| `pin_confirmations.pin_id → pins(id)` | `RESTRICT` | Preserves corroboration records alongside soft-removed pins. |
| `pin_confirmations.user_id → users(id)` | `RESTRICT` | Prevents silently altering historical confirmation counts. |
| `pin_progress_feedback.pin_id → pins(id)` | `RESTRICT` | Preserves progress feedback records alongside soft-removed pins. |
| `pin_progress_feedback.user_id → users(id)` | `RESTRICT` | Prevents silently altering historical feedback records. |
| `pin_status_history.pin_id → pins(id)` | `RESTRICT` | Append-only history must never be cascade-deleted. |
| `pin_status_history.actor_id → users(id)` | `RESTRICT` | Append-only accountability rows must never silently orphan actor attribution. |
| `flags.pin_id → pins(id)` | `RESTRICT` | Preserves moderation records alongside soft-removed pins. |
| `flags.reporter_id → users(id)` | `RESTRICT` | Preserves flag reporter attribution for moderation accountability. |
| `flags.duplicate_candidate_pin_id → pins(id)` | `SET NULL` | Non-essential reference link (defensive only). |
| `flags.reviewed_by → users(id)` | `RESTRICT` | Accountability records must never silently orphan reviewer attribution. |
| `audit_logs.actor_id → users(id)` | `RESTRICT` | Append-only audit logs must never be mutated or cascaded on user deletion. |
| `heritage_contributions.(pin_id, heritage_pin_type) → pins(id, type)` | `RESTRICT` | Preserves contribution history targeting curated `CULTURAL_PLACE` pins. |
| `heritage_contributions.submitted_by → users(id)` | `RESTRICT` | Preserves contributor attribution (`Q-14` governs anonymization). |
| `heritage_contributions.(proposed_category_id, heritage_pin_type) → pin_categories(id, pin_type)` | `RESTRICT` | Prevents deleting `CULTURAL_PLACE` categories referenced by contributions; use `is_active = FALSE` instead. |
| `heritage_contributions.reviewed_by → users(id)` | `RESTRICT` | Accountability records must never silently orphan reviewer attribution. |
| `heritage_contributions.(resulting_pin_id, heritage_pin_type) → pins(id, type)` | `SET NULL (resulting_pin_id)` | Non-essential FK delete action; PostgreSQL 15+ column-list `SET NULL` preserves `NOT NULL` `heritage_pin_type`. Note: hard-deleting a pin referenced by an `APPROVED` `NEW_PLACE` row is still prevented by the bidirectional `CHECK` constraint requiring `resulting_pin_id IS NOT NULL` (consistent with soft removal via `visibility = 'REMOVED'`). |
| `service_area_boundaries.validated_by → users(id)` | `RESTRICT` | Preserves accountability for who validated an authoritative boundary polygon. |

*(Because `audit_logs` and `pin_status_history` use `ON DELETE RESTRICT` on all FKs, no parent deletion can trigger a cascading `DELETE` or `UPDATE` against append-only tables.)*

> **Account deletion policy (`Q-14` — approved):** Use **anonymization, not hard deletion**. Anonymize the user account while preserving necessary historical relationships (`pins`, `pin_confirmations`, `pin_status_history`, `audit_logs`), revoke all active `auth_sessions`, and prevent the anonymized account from signing in again. Exact anonymized field values (tombstone format), retention periods, and photo/session metadata purge policy remain open implementation details.

---

## 9. Indexing Strategy (Mapped to API Queries)

| Index | Table | Columns / Predicate | API Query / Pattern Served |
| --- | --- | --- | --- |
| `uq_users_email` | `users` | `UNIQUE (email)` *(paired with DB non-empty / `LOWER()` / no-`[[:space:]]` `CHECK`; full trimming, Unicode whitespace, and control-character validation in service layer, Section 4.5)* | Login, registration duplicate check (normalized `$1`) |
| `idx_users_role_status` | `users` | `(role, account_status)` | `GET /admin/users` role/status filters *(unindexed `created_at`/search sort acceptable at pilot scale; add if needed)* |
| `idx_auth_sessions_user_active` | `auth_sessions` | `(user_id) WHERE revoked_at IS NULL` | Logout-all / user suspension revocation |
| `idx_auth_sessions_expires_at` | `auth_sessions` | `(expires_at)` | Periodic expired-session cleanup |
| `idx_pin_categories_type_active` | `pin_categories` | `(pin_type, is_active, sort_order)` | Category lists for submission & filter UI |
| `idx_pins_location_public_gist` | `pins` | `GiST (location) WHERE visibility = 'PUBLIC'` | `GET /pins?west=&south=&east=&north=` viewport filter *(result sorting by `created_at DESC, id DESC` runs over the filtered viewport subset)* |
| `idx_pins_location_geog_gist` | `pins` | `GiST ((location::geography)) WHERE visibility = 'PUBLIC' AND type = 'PROBLEM' AND administrative_status <> 'ARCHIVED'` *(optional; drop `type`/`status` filters if `GET /pins/nearby` also serves non-problem pins)* | `GET /pins/nearby` meter-based duplicate check |
| `idx_pins_public_recent` | `pins` | `(created_at DESC, id DESC) WHERE visibility = 'PUBLIC'` | Unfiltered `GET /pins` feed with cursor pagination |
| `idx_pins_public_type_created` | `pins` | `(type, created_at DESC, id DESC) WHERE visibility = 'PUBLIC'` | `GET /pins?type=...`, `GET /updates`, `GET /heritage/places` without status filter |
| `idx_pins_public_list` | `pins` | `(type, administrative_status, created_at DESC, id DESC) WHERE visibility = 'PUBLIC'` | `GET /pins?type=...&administrativeStatus=...` *(if `administrativeStatus` without `type` becomes common, add `(administrative_status, created_at DESC, id DESC) WHERE visibility = 'PUBLIC'`)* |
| `idx_pins_public_category` | `pins` | `(category_id, created_at DESC, id DESC) WHERE visibility = 'PUBLIC'` | Category filter on `GET /pins` |
| `idx_pins_public_verification` | `pins` | `(community_verification_state, created_at DESC, id DESC) WHERE visibility = 'PUBLIC'` | Verification filter on `GET /pins` |
| `idx_pins_neighborhood_lower` | `pins` | `(LOWER(neighborhood)) WHERE visibility = 'PUBLIC' AND neighborhood IS NOT NULL` | `GET /pins?neighborhood=...` *(trim/normalize input in service before lookup)* |
| `idx_pins_author_created` | `pins` | `(author_id, created_at DESC)` | User's own submissions & ownership checks |
| `idx_pins_updates_expires` | `pins` | `(expires_at) WHERE type = 'COMMUNITY_UPDATE' AND visibility = 'PUBLIC' AND expires_at IS NOT NULL` | `UPD-04` expiry/archival queries |
| `idx_pins_duplicate_of` *(deferred — not implemented in Migration 5)* | `pins` | `(duplicate_of_pin_id) WHERE duplicate_of_pin_id IS NOT NULL` | Deferred pending `D-DUP` |
| `idx_pin_photos_pin_active` | `pin_photos` | `(pin_id, sort_order, id ASC) WHERE deleted_at IS NULL AND exif_stripped = TRUE` | Loading public pin gallery/thumbnails **when joined to `pins` with `p.visibility = 'PUBLIC'`** |
| `idx_pin_confirmations_user` | `pin_confirmations` | `(user_id, created_at DESC)` | User confirmation history / activity *(pin-level counts already use the leading `pin_id` column of `UNIQUE (pin_id, user_id)`)* |
| `idx_pin_progress_feedback_pin_fb` | `pin_progress_feedback` | `(pin_id, feedback)` | Aggregating `STILL_ACTIVE` vs `APPEARS_RESOLVED` counts |
| `uq_pin_status_history_initial` | `pin_status_history` | `UNIQUE (pin_id) WHERE old_status IS NULL` | Guarantees at most one initial `'OPEN'` history row per pin |
| `idx_pin_status_history_pin_created` | `pin_status_history` | `(pin_id, created_at ASC, id ASC)` | Chronological status history on `GET /pins/:pinId` |
| `uq_flags_active_pin_reporter` | `flags` | `UNIQUE (pin_id, reporter_id) WHERE status IN ('OPEN', 'UNDER_REVIEW')` | Duplicate active flag prevention |
| `idx_flags_queue` | `flags` | `(status, created_at ASC, id ASC) WHERE status IN ('OPEN', 'UNDER_REVIEW')` | `GET /admin/flags` active moderation queue with cursor pagination *(historical `DISMISSED`/`ACTIONED` browsing uses a separate index if load warrants)* |
| `idx_flags_pin` | `flags` | `(pin_id, created_at DESC)` | Flags associated with a pin |
| `idx_audit_logs_created` | `audit_logs` | `(created_at DESC, id DESC)` | `GET /admin/audit-logs` cursor pagination |
| `idx_audit_logs_entity` | `audit_logs` | `(entity_type, entity_id, created_at DESC, id DESC)` | Entity-scoped audit inspection with cursor pagination |
| `idx_audit_logs_actor` | `audit_logs` | `(actor_id, created_at DESC, id DESC) WHERE actor_id IS NOT NULL` | Actor-scoped audit inspection with cursor pagination |
| `idx_heritage_contrib_status` | `heritage_contributions` | `(status, created_at ASC, id ASC)` | `GET /admin/heritage/contributions` queue with cursor pagination |
| `idx_heritage_contrib_pin` | `heritage_contributions` | `(pin_id) WHERE pin_id IS NOT NULL` | Pending suggestions for a place |
| `idx_notifications_user_unread` | `notifications` | `(user_id, created_at DESC, id DESC) WHERE read_at IS NULL` | Unread badge count & unread filter |
| `idx_notifications_user_all` | `notifications` | `(user_id, created_at DESC, id DESC)` | `GET /notifications` cursor pagination |
| `idx_service_area_geom_gist` | `service_area_boundaries` | `GiST (geom) WHERE is_active = TRUE` *(filter `boundary_type = 'SERVICE_AREA'` in query; narrow predicate if many active neighborhood polygons are added later)* | `ST_Covers` geofence check |

*Optional candidate indexes (add only if query patterns warrant):*
- `audit_logs (action, created_at DESC, id DESC)` if `GET /admin/audit-logs` frequently filters by `action`.
- `auth_sessions (replaced_by_session_id) WHERE replaced_by_session_id IS NOT NULL` if Option B refresh-token reuse walks rotation chains.
- `pins (administrative_status, created_at DESC, id DESC) WHERE visibility = 'PUBLIC'` if status filtering without `type` grows frequent.

*Keyword search (`GET /pins?q=...`):* For MVP, parameterized `ILIKE` on `title`/`description` or a lightweight PostgreSQL `tsvector` (`GIN`) index using the `'simple'` dictionary (important: `'english'` stemming breaks Afaan Oromoo and Amharic terms!). Defer `pg_trgm` unless search volume requires fuzzy matching (no extra extension needed initially).

*Key index discipline:* Omit redundant single-column indexes already covered by the leading column of a `UNIQUE` or composite index (e.g., `UNIQUE (pin_id, user_id)` already serves `WHERE pin_id = $1`).

---

## 10. Mapping: Tables ↔ Backend Modules ↔ API Resources

| Database Table(s) | Owning Backend Module | Contracted API Endpoints (`/api/v1`) |
| --- | --- | --- |
| `users`, `auth_sessions` | **Auth** | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` |
| `users`, `audit_logs` | **Users** | `GET /admin/users`, `PATCH /admin/users/:userId/role` *(plus future profile endpoints)* |
| `pin_categories` | **Reports** (`categories`) | Category filters on `GET /pins`; future category listing/management endpoints |
| `pins`, `service_area_boundaries` | **Reports** (`pins`, `locations`, `community-updates`) | `GET /pins`, `POST /pins`, `GET /pins/:pinId`, `PATCH /pins/:pinId`, `GET /pins/nearby`, `GET /updates`, `POST /updates` |
| `pin_photos` | **Reports** (`media`) | `POST /pins/:pinId/photos`, `DELETE /pins/:pinId/photos/:photoId` |
| `pin_confirmations` | **Reports** (`confirmations`) | `POST /pins/:pinId/confirmations`, `DELETE /pins/:pinId/confirmations/me` |
| `pin_progress_feedback` | **Reports** (`feedback`) | `PUT /pins/:pinId/progress-feedback`, `DELETE /pins/:pinId/progress-feedback/me` |
| `pin_status_history` | **Reports** (`status-history`) / **Moderation** | Returned in `GET /pins/:pinId`; written by `PATCH /admin/pins/:pinId/status` |
| `heritage_contributions`, `pins` | **Reports** (`heritage`) / **Moderation** | `GET /heritage/places`, `POST /heritage/contributions`, `GET /admin/heritage/contributions`, `PATCH /admin/heritage/contributions/:id` |
| `flags`, `pins`, `pin_status_history`, `audit_logs` | **Moderation** | `POST /pins/:pinId/flags`, `GET /admin/flags`, `PATCH /admin/flags/:flagId`, `PATCH /admin/pins/:pinId/visibility`, `PATCH /admin/pins/:pinId/status` |
| `notifications` | **Notifications** | `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` |
| Read aggregates across `pins`, `flags`, `pin_confirmations`, `users` | **Dashboard** | `GET /admin/overview` *(no dedicated analytics tables needed for MVP)* |
| `audit_logs` | **Audit** | `GET /admin/audit-logs` |
| `schema_migrations` *(plus DB ping)* | **System** | `GET /health`, `GET /health/database`, CLI `migrate` / `migrate:status` |

---

## 11. Proposed Migration Sequence (Task 2 Compatible)

All future migration files will be placed in `backend/migrations/` using `YYYYMMDDHHMMSS_description.sql`.

### Constraints imposed by the existing Task 2 runner
1. **No `BEGIN`/`COMMIT` inside SQL files:** `applyMigration()` wraps every file in its own transaction.
2. **No `CREATE INDEX CONCURRENTLY` inside migrations:** PostgreSQL forbids `CONCURRENTLY` inside a transaction block. Standard `CREATE INDEX` is safe for initial table creation on empty tables.
3. **No automatic `CREATE EXTENSION` without explicit approval:** Consistent with `backend/migrations/README.md`, PostGIS 3.7 must be pre-enabled in the database environment (or explicitly approved as a DBA/provisioning prerequisite). Verify availability with a read-only check before running application migrations.
4. **Immutability:** Applied migrations are SHA-256 checksummed and must never be edited after execution.
5. **Advisory lock:** Serialized across processes with `MIGRATION_LOCK_KEY = 1162103887`.
6. **Read-only status:** `migrate:status` verifies table existence via `to_regclass('schema_migrations')` and performs no DDL/DML.

### Migration sequence (Steps 1–8 implemented in Task 4; Steps 9–10 deferred)

| Step | Proposed Filename | Dependencies | Contents | Priority |
| --- | --- | --- | --- | --- |
| Prereq | *(Database provisioning — not a migration unless approved)* | DBA / infra | Confirm PostgreSQL 18 + PostGIS 3.7 extension is enabled in `public` (or agreed schema) AND provision separate migration/owner vs runtime DB roles (Section 12.1; `D-ROLES`). | P0 |
| 1 | `..._create_trigger_functions.sql` | Prereq | Create shared `set_updated_at()` and `prevent_append_only_mutation()` trigger functions. | P0 |
| 2 | `..._create_users.sql` | Step 1 *(**independent** of `Q-03`)* | `users` (non-empty / `LOWER()` / no-`[[:space:]]` email `CHECK`, `uq_users_email`, `password_hash` non-empty check, flexible `preferred_language` default `'en'`, `idx_users_role_status`, `set_updated_at()` trigger; no `display_name` length or language allowlist `CHECK`). | P0 |
| 3 | `..._create_pin_categories.sql` | Step 1 | `pin_categories` lookup table, `(pin_type, code)` and `(id, pin_type)` unique constraints, non-blank/sort checks, indexes, `set_updated_at()` trigger. *(Category seed rows kept in a separate reviewed seed/migration once taxonomy is approved.)* | P0 |
| 4 | `..._create_service_area_boundaries.sql` | Prereq (PostGIS), Step 2 (`users`) | `service_area_boundaries` (`MultiPolygon`, `SRID 4326`), validity & active-validation checks, partial unique active index, GiST index. *(Ships empty until `Q-01` is approved.)* | P0 infra |
| 5 | `..._create_pins.sql` | Prereq (PostGIS), Steps 1, 2 (`users`), 3 (`pin_categories`) | `pins` table, `UNIQUE (id, type)`, composite FK to `pin_categories`, `geometry(Point, 4326)` checks, `expires_at` & `neighborhood` checks, GiST & B-tree indexes (`idx_pins_public_recent`, `idx_pins_public_type_created`, `idx_pins_public_list`, etc.), `set_updated_at()` trigger. *(No `title`/`description` length CHECKs per `D-LEN`; no `duplicate_of_pin_id` per `D-DUP`.)* | P0 |
| 6 | `..._create_pin_media_and_participation.sql` | Steps 1, 2 (`users`), 5 (`pins`) | `pin_photos`, `pin_confirmations`, `pin_progress_feedback` (`set_updated_at()` trigger), `pin_status_history` (full domain/initial-status/actor CHECKs, `uq_pin_status_history_initial`, `BEFORE UPDATE OR DELETE` + `BEFORE TRUNCATE` append-only triggers). | P0 |
| 7 | `..._create_moderation_and_audit.sql` | Steps 1, 2 (`users`), 5 (`pins`) | `flags` (partial unique active flag index, lifecycle CHECKs, `set_updated_at()` trigger) and `audit_logs` (`actor_role` & pairing CHECKs, JSON object checks, `BEFORE UPDATE OR DELETE` + `BEFORE TRUNCATE` append-only triggers, indexes). | P0 |
| 8 | `..._create_heritage_contributions.sql` | Prereq (PostGIS), Steps 1, 2 (`users`), 3 (`pin_categories`), 5 (`pins`) | `heritage_contributions` (`heritage_pin_type`, composite FKs to `pin_categories(id, pin_type)` and `pins(id, type)` including `ON DELETE SET NULL (resulting_pin_id)`, `proposed_location` bounds CHECK, conditional/review/bidirectional `resulting_pin_id` CHECKs, indexes, `set_updated_at()` trigger). | P1 |
| 9 | `..._create_notifications.sql` | Step 2 (`users`) | `notifications` (non-empty/pairing/payload/`read_at` CHECKs, unread partial index, pagination index). | P1 (confirm `Q-13`) |
| 10 *(conditional on `Q-03`)* | `..._create_auth_sessions.sql` | Step 2 (`users`) **+ finalized `Q-03` Auth ADR** | `auth_sessions` (final columns/constraints/indexes per `Q-03`, self-FK, `idx_auth_sessions_user_active`, `idx_auth_sessions_expires_at`). Does **not** block Steps 3–9. | P0 *(blocked by `Q-03`)* |
| Post-migrate | *(External provisioning / grant step — not a migration modifying roles)* | Prereq (`D-ROLES`), applied Steps 1–9 *(and Step 10 once `Q-03` is resolved)* | Apply least-privilege `REVOKE`/`GRANT` statements as the owner/admin role: revoke from `PUBLIC`; grant runtime role `SELECT, INSERT` only on `audit_logs` and `pin_status_history` (no `UPDATE`, `DELETE`, or `TRUNCATE`), and required DML only on other tables. | P0 |

*Decoupling note:* `create_users.sql` (Step 2) stores `password_hash` as an opaque `TEXT` column and `email_verified_at` as a nullable hook, so **no core table in Steps 3–9 depends on `auth_sessions` or the open `Q-03` decision**. Once `Q-03` is resolved via an Auth ADR, `create_auth_sessions.sql` can be added at any point after Step 2 using the next timestamp-prefixed filename (shown as Step 10 here so the unblocked Steps 1–9 order stays clear).

*Rollback guidance:* Because the Task 2 runner is forward-only, every migration PR should document its matching manual rollback SQL (reverse `DROP TABLE ...` order) for development/recovery, and production rollbacks must rely on pre-migration backups and forward-fix migrations once real data exists.

*Seed strategy:* Keep non-schema seed data (initial category taxonomy once validated, curated heritage places once verified, active Jimma boundary polygon once approved, non-production test accounts) **separate** from structural DDL migrations so environments never accidentally load test or unapproved data.

---

## 12. Security, Privacy, and Maintainability Considerations

### 12.1 Security controls at database layer
- **Password & token storage:** `users.password_hash` stores a modern slow hash only; `auth_sessions.token_hash` stores hashed tokens only (never raw JWTs/refresh tokens).
- **Parameterized queries only:** All repository queries use `$1, $2, ...` placeholders via `pg`.
- **No direct client access:** Neither Frontend nor Dashboard connects to PostgreSQL or object storage credentials.
- **Role escalation protection:** `users.role` changes happen only through admin-authorized endpoints and always write an `audit_logs` entry capturing `before_data`, `after_data`, `actor_id`, `actor_role`, and `reason`.

#### Append-only protection & PostgreSQL table ownership (`audit_logs`, `pin_status_history`)

Simply running `REVOKE UPDATE, DELETE` is **ineffective** if the runtime backend role also **owns** the tables (e.g., because the same `DATABASE_URL` runs both migrations and the API server). In PostgreSQL, a table owner (or superuser) can bypass revoked grants, re-grant itself privileges, run `TRUNCATE`, or execute `ALTER TABLE ... DISABLE TRIGGER` / `DROP TRIGGER`.

To make append-only protection genuinely enforceable, use **role separation plus defense-in-depth triggers**:

1. **Separate migration/owner and runtime roles (required for enforceability):**
   - **Migration / schema-owner role** (illustrative name: `echomap_migrator`): owns all tables, sequences, trigger functions, and `schema_migrations`; executes `migrate` / `migrate:status` only during controlled deployment steps. Never used by the running API server.
   - **Runtime application role** (illustrative name: `echomap_app`): non-superuser, non-owner, `NOINHERIT` (no membership in the owner role), no DDL privileges.
   - Revoke default/broad privileges from `PUBLIC`.
   - Grant the runtime role **`SELECT, INSERT` only** on `audit_logs` and `pin_status_history` — explicitly excluding `UPDATE`, `DELETE`, `TRUNCATE`, `REFERENCES`, and `TRIGGER`.
   - Grant only required DML on all other application tables (e.g., `DELETE` on `auth_sessions`, `pin_confirmations`, `pin_progress_feedback`, and `notifications` as required by the API contract).
   - *Task 2 & env config note:* `backend/migrations/README.md` states migration commands never modify PostgreSQL roles, and `backend/src/config/env.ts` currently validates only a single `DATABASE_URL`. Role creation/grants must therefore be provisioned externally (DBA/infra step), and deployment configuration must supply separate migration vs runtime credentials (tracked in `D-ROLES`; no code changes made here).
2. **Complementary append-only triggers (defense-in-depth, NOT a substitute for role separation):**
   - Attach `prevent_append_only_mutation()` as `BEFORE UPDATE OR DELETE` (row-level) and `BEFORE TRUNCATE` (statement-level) triggers on both `audit_logs` and `pin_status_history`, raising an exception on mutation attempts.
   - *What triggers stop:* accidental `UPDATE`/`DELETE`/`TRUNCATE` bugs from misconfigured roles or non-superuser sessions (including local dev environments that may temporarily share one role).
   - *What triggers do NOT stop:* a table owner or superuser can disable or drop them.
3. **Referential integrity alignment:** All FKs from `audit_logs` and `pin_status_history` use `ON DELETE RESTRICT` (Section 8.3), so deleting a parent row cannot silently cascade or nullify append-only records.
4. **Retention / legal purge caveat (`Q-14`):** If future policy requires purging old `audit_logs` or scrubbing PII from JSONB snapshots, the runtime role must remain unable to perform it; execute via an audited, privileged DBA/maintenance runbook (or future partition detachment).

### 12.2 Privacy controls
- **Public/private separation:** `users.email`, `users.password_hash`, `users.email_verified_at`, `auth_sessions.*`, and `audit_logs.*` are never returned in public DTOs.
- **Location privacy:** Persist only the pin location explicitly submitted by the user — never live device location or background tracks.
- **Image EXIF privacy & public media visibility:** `pin_photos.exif_stripped` tracks server-side EXIF stripping on both main image and thumbnails (GPS/device metadata removed before storage/public exposure). Public queries must join `pins` and enforce **all three** predicates: `pp.exif_stripped = TRUE AND pp.deleted_at IS NULL AND p.visibility = 'PUBLIC'`. Storage delivery (`Q-11`) must ensure unstripped, deleted, or hidden-pin assets cannot leak via direct public URLs.
- **Audit redaction:** `audit_logs.before_data` and `after_data` must be sanitized by the audit service before insertion (strip passwords, tokens, emails where unnecessary, raw request bodies).
- **Account minimization & retention:** `auth_sessions.user_agent` and retention windows for deactivated accounts, removed photos, and audit logs remain governed by `Q-14`.

### 12.3 Scalability and maintainability
- **Bounded cursor pagination:** All list indexes end with `(created_at DESC, id DESC)` (or `ASC` for FIFO moderation queues) to support deterministic keyset/cursor pagination without expensive `OFFSET` scans.
- **Partial indexes:** Public-only, active-only, and unread-only partial indexes keep index sizes small and cache-friendly as hidden/removed/read rows accumulate.
- **No premature sharding/partitioning:** Single PostgreSQL 18 instance handles pilot scale easily. If `audit_logs` or `notifications` ever reach tens of millions of rows, declarative range partitioning by `created_at` (monthly/yearly) can be introduced cleanly.
- **Zero ORM lock-in:** Matches existing `node-postgres` (`pg`) repository pattern with explicit SQL and full PostGIS fidelity.

---

## 13. Unresolved Questions Requiring Team / Mentor Approval

Items below are **not** silently resolved by this design and must be confirmed before dependent migrations or features are finalized:

| Ref | Question | Impact on schema / implementation | Owner |
| --- | --- | --- | --- |
| `Q-01` | Authoritative Jimma City boundary polygon & source | Required before seeding `service_area_boundaries` and enabling strict `ST_Covers` geofencing. Also decide behavior when no active boundary exists (fail closed vs dev flag). | Chara + Meti |
| `Q-02` | Pilot neighborhoods / kebeles | Determines whether `pins.neighborhood` stays free-text/allowlist or evolves into a normalized `neighborhoods` PostGIS table. | All |
| `Q-03` | Authentication / session strategy | **APPROVED (server-side HttpOnly cookie sessions + CSRF + Argon2id).** Do **not** use Bearer JWT/refresh-token as primary auth. Remaining configurable details: session lifetime, cookie attributes, rotation/reuse policy, token-hash params, Argon2id cost params. `create_auth_sessions.sql` remains a **required future additive migration**. | Chara |
| `Q-04` | Email verification & password reset | **APPROVED (email verification required).** `users.email_verified_at` already exists in Migration 2. Token storage table (hashed, single-use, expiring tokens) and email delivery provider/config remain **future implementation work**. | Chara |
| `Q-05` | Photo policy for problem reports | **APPROVED (optional photo; upload or client-side camera capture via same backend pipeline; EXIF stripping; safe public variants; private originals; storage abstraction).** Storage provider remains open (`Q-11`). | All |
| `Q-06` | Community confirmation quorum | **APPROVED (`3` distinct eligible verified residents, configurable via env).** Never hardcoded in SQL; never sets `administrative_status = 'RESOLVED'`. | Chara + Meti |
| `Q-07` | Author edit/delete rules & progress-feedback history | **APPROVED (`Q-07` & `D-EDIT-VERIFY` Option B).** Owners may edit title, description, category, location, and own photos; pin type immutable; audit history preserved; material edits start a new verification round and reset `community_verification_state` without deleting prior rounds/confirmations (prior confirmers may confirm again once per new round). Open: exact rule for "substantial" description change, whether `pins.current_verification_round_id` should be cached, and whether `pin_progress_feedback` toggles need a history table. | All |
| `Q-08` | Moderator vs Admin exact permissions | **APPROVED.** Moderators: review flags, hide/restore content, change administrative pin status, review heritage contributions. Admins only: user management, role management, system config, category management. Open: moderator `audit_logs` visibility scope and read-only category access. | Chara + Meti |
| `Q-11` | Media storage provider & upload flow | Determines `pin_photos.storage_provider`, `public_url` vs signed URLs, object-storage protection/invalidation for unstripped, soft-deleted, or `HIDDEN`/`REMOVED`-pin photos, max file size, and allowed MIME types. | Chara |
| `Q-12` | Categories, taxonomy & localization strategy | Multilingual support is an adopted **product requirement** with English (`en`), Afaan Oromo (`om`), and Amharic (`am`) as the initial planned application languages (additional languages may be considered as community needs are assessed). `users.preferred_language` currently stores flexible `TEXT DEFAULT 'en'` with no DB allowlist `CHECK`. Remaining open items: final category codes per pin type (`PRD.md` 8.1 is illustrative), code naming format, and whether `pin_categories` stores `label_en`/`label_om`/`label_am` columns vs JSONB vs frontend-only translations. | Adil + All |
| `Q-13` | Notifications priority & event taxonomy | Confirm whether `notifications` ships in P0 or P1 and agree on exact `type` values and payload shapes. | All |
| `Q-14` | Data retention, deletion & anonymization policy | **APPROVED (anonymization, not hard deletion; revoke active sessions; block sign-in; preserve historical relationships).** Open: exact anonymized field values, retention periods, and photo/session metadata purge policy. | Chara + Meti |
| `Q-15` | Flag reasons & appeals workflow | **Eight flag reasons provisionally approved and implemented** in Migration 7 (`chk_flags_reason`, Section 5.9). Whether an `appeals` table is needed later remains deferred from MVP. | All |
| `Q-16` | Heritage attribution & curation policy | Confirm required attribution fields, whether `source_attribution` applies beyond `CULTURAL_PLACE`, and whether `NEW_PLACE` submissions require moderation for trusted roles. | Adil + Muaz |
| New (`D-DUP`) | Duplicate radius, time window & link workflow | **APPROVED policy (suggest nearby, never auto-reject/auto-merge, moderator link/unlink preserving originals & history, configurable radius).** Proposed future additive column `pins.duplicate_of_pin_id` + index is **NOT implemented in Migration 5** (distinct from `flags.duplicate_candidate_pin_id` in Migration 7). Open: numeric radius, time window, exact link/unlink API paths. | Chara + Muaz + Meti |
| New (`D-STAT`) | `administrative_status` & transition rules across pin types | **APPROVED combinations:** `PROBLEM` (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED`); `COMMUNITY_UPDATE` & `CULTURAL_PLACE` (`OPEN`, `ARCHIVED`). Migration 5 currently has only the shared domain CHECK — add type/status constraint via future additive migration. Open: transition graph (e.g., reopening) and non-`PROBLEM` initial `OPEN` history rows. | Chara + Meti |
| New (`D-POSTGIS`) | PostGIS extension provisioning | Confirm who/what step enables PostGIS 3.7 in dev/staging/prod since Task 2 migrations do not manage extensions. | Chara |
| New (`D-ROLES`) | Database role separation & migration credentials | Confirm exact migration/owner vs runtime role names, provisioning ownership (dev vs staging/prod), post-migration grant automation, and how separate migration vs runtime `DATABASE_URL` credentials will be wired (`env.ts` currently defines one URL). | Chara |
| New (`D-HIST-INIT`) | Initial `pin_status_history` row conventions | Confirm `source = 'SYSTEM'` (vs allowing `'MODERATOR'`/`'ADMIN'` on curated creation), whether `actor_id` is `NULL` or the creating user's ID, and the agreed non-empty initial `reason` text for new pins. | Chara + Meti |
| New (`D-LEN`) | Field length limits | **Deferred — no DB length `CHECK` constraints are implemented for `users.display_name`, `pins.title`, or `pins.description` (or max length on `email`).** Confirm planned service-level validation limits (and any future DB constraints) for `email`, `display_name`, `title`, `description`, `reason`, `details`, `resolution_note`, `review_note`, `caption`, and `source_attribution` across backend validation and Frontend/Dashboard forms. | All |

---

## 14. Explicit Out-of-Scope Items

The following are deliberately **excluded** from this initial schema:

- `schema_migrations` modifications (owned by Task 2).
- Executable SQL migration files and seed data scripts.
- Native mobile app / push notification device-token tables (`P2`).
- Email delivery logs / verification / password-reset token tables (pending `Q-04`).
- Municipal ERP / external dispatch integration tables (`D-12`).
- Public comments, discussion threads, reactions/likes, or private messaging.
- Full-text search external engines or `pg_trgm` / `citext` extension dependencies.
- `appeals` table (deferred from the MVP; a future appeals workflow/table remains a separate consideration. Q-15's eight flag reasons are provisionally approved and implemented).
- Separate analytics / reporting warehouse tables (`Dashboard` queries live indexed tables for MVP).
- Fabricated Jimma City polygons, kebele lists, or heritage coordinates.
