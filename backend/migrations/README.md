# EchoMap Jimma Database Migrations

This directory contains version-controlled SQL migration files for the
EchoMap Jimma PostgreSQL/PostGIS database.

Migrate files live outside `backend/src` so TypeScript does not compile them.

## Naming convention

Use the format:

```text
YYYYMMDDHHMMSS_description.sql
```

Example:

```text
20260101120000_add_example_column.sql
```

Rules:

- Migration filenames must be unique and use the `.sql` extension.
- Migrations are applied in ascending filename (lexicographic) order.
- Applied migrations must never be edited.
- New schema changes require a new migration file.
- Migration contents are checksummed with SHA-256. If an already-applied
  migration's checksum changes, the runner fails and requires review.
- Applied migrations must not be deleted from this directory.
- Migration files must not include their own `BEGIN`/`COMMIT` statements;
  the runner wraps each migration in a transaction.

No application schema migrations are included in Task 2.

## Implemented and deferred migrations (Task 4)

All implemented migrations follow the approved `ducs/DATABASE_SCHEMA_DESIGN.md`
and have been validated statically and via mocked runner tests only (not yet
executed against a live PostgreSQL database).

### Implemented migrations (8 files, 11 tables)

| Order | Filename | Objects / Notes | Prerequisites |
| --- | --- | --- | --- |
| 1 | `20261225200001_create_trigger_functions.sql` | `set_updated_at()`, `prevent_append_only_mutation()` | PostgreSQL 18 |
| 2 | `20261225200002_create_users.sql` | `users` (independent of `Q-03`) | Step 1 |
| 3 | `20261225200003_create_pin_categories.sql` | `pin_categories` (DDL only; no seed rows pending `Q-12`) | Step 1 |
| 4 | `20261225200004_create_service_area_boundaries.sql` | `service_area_boundaries` (empty DDL only; no fabricated polygon pending `Q-01`) | PostGIS 3.7 (`D-POSTGIS`), Step 2 |
| 5 | `20261225200005_create_pins.sql` | `pins` (`UNIQUE (id, type)`, composite FK, GiST & B-tree indexes) | PostGIS 3.7 (`D-POSTGIS`), Steps 1–3 |
| 6 | `20261225200006_create_pin_media_and_participation.sql` | `pin_photos`, `pin_confirmations`, `pin_progress_feedback`, `pin_status_history` (append-only triggers) | Steps 1, 2, 5 |
| 7 | `20261225200007_create_moderation_and_audit.sql` | `flags`, `audit_logs` (append-only triggers) | Steps 1, 2, 5 |
| 8 | `20261225200008_create_heritage_contributions.sql` | `heritage_contributions` (composite FKs + bidirectional `resulting_pin_id` CHECK) | PostGIS 3.7 (`D-POSTGIS`), Steps 1–3, 5 |

### Deferred migrations (not created in Task 4)

- `create_auth_sessions.sql` (`auth_sessions`) — blocked by open Auth ADR decision `Q-03`.
- `create_notifications.sql` (`notifications`) — deferred pending `Q-13` (P0 vs P1 priority, event taxonomy, and payload shapes).

See `ducs/DATABASE_IMPLEMENTATION_REPORT.md` for full readiness analysis, provisioning details, and validation status.

## External prerequisites (not managed by migrations)

### PostGIS 3.7 (`D-POSTGIS`)

Migrations `20261225200004`, `20261225200005`, and `20261225200008` use PostGIS
`geometry(...)` columns, spatial constraints, and GiST indexes. Migration files
deliberately do **not** execute `CREATE EXTENSION postgis`. PostGIS 3.7 must be
pre-enabled externally in the target database before running migrations.

### Database role separation (`D-ROLES`)

Append-only protection on `pin_status_history` and `audit_logs` uses both
defense-in-depth triggers (`prevent_append_only_mutation()`) and **separate
PostgreSQL roles**:

- A migration/owner role executes migrations and owns schema objects.
- A non-owner, `NOINHERIT` runtime application role runs the API server and
  receives `SELECT, INSERT` only on `audit_logs` and `pin_status_history`
  (no `UPDATE`, `DELETE`, or `TRUNCATE`).

Migration files deliberately do **not** execute `CREATE ROLE`, `ALTER ROLE`,
`GRANT`, or `REVOKE`. Note that `backend/src/config/env.ts` currently reads a
single `DATABASE_URL`; deployment must supply separate migration vs runtime
credentials once `D-ROLES` is approved.

## Tracking table

The runner automatically creates `schema_migrations` on first execution:

- `id`: `BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY`
- `name`: `TEXT NOT NULL UNIQUE`
- `checksum`: `TEXT NOT NULL`
- `applied_at`: `TIMESTAMPTZ NOT NULL DEFAULT NOW()`

Each migration and its tracking record are committed in the same transaction.
If a migration fails, the transaction is rolled back and no tracking record is
written.

## Concurrency safety

The runner serializes migration runs with a PostgreSQL advisory lock
(key `1162103887`) acquired on the same dedicated client used for migration
operations and held until the operation completes. The lock is always released
in a `finally` block and the client is always returned to the pool.

Lock acquisition waits for an in-progress migration to finish; no arbitrary
lock timeout is used.

## Commands

Run from the repository root:

```bash
npm --prefix backend run migrate
npm --prefix backend run migrate:status
```

- `migrate` applies pending migrations.
- `migrate:status` displays applied, pending, modified, and missing migrations.

For deployment after building the backend, run the compiled CLI directly:

```bash
npm --prefix backend run build
node backend/dist/database/migrate-cli.js up
node backend/dist/database/migrate-cli.js status
```

Both source and compiled commands use the centralized backend environment
configuration and `DATABASE_URL`.

## Development and deployment workflow

1. Create a new migration with the next timestamp-prefixed filename.
2. Review the SQL and run `npm --prefix backend run migrate` against a local
   development database.
3. Check `npm --prefix backend run migrate:status` to verify applied state.
4. Run typecheck and build before review:
   ```bash
   npm --prefix backend run typecheck
   npm --prefix backend run build
   ```
5. In deployment, run migrations as a controlled release step before starting
   the new application version, after confirming database backups, verifying
   PostGIS 3.7 is pre-enabled (`D-POSTGIS`), and using the migration/owner
   database role (`D-ROLES`).
6. After applying migrations, apply approved least-privilege `GRANT`/`REVOKE`
   statements externally as the owner/admin role so the runtime role has
   `SELECT, INSERT` only on `audit_logs` and `pin_status_history` and required
   DML on other application tables.

These commands never drop, reset, or recreate the database, modify database
roles, or enable/disable PostgreSQL extensions. Migration execution must use
an appropriately privileged database role for the SQL being applied.

## Safety restrictions and rollback notes

- Never edit or delete a migration file after it has been applied; add a new
  timestamped forward-fix migration instead.
- Do not add `BEGIN`, `COMMIT`, `ROLLBACK`, `CREATE INDEX CONCURRENTLY`,
  `CREATE EXTENSION`, or role-management statements to migration files.
- Because the Task 2 runner is forward-only, rely on verified pre-migration
  backups and forward-fix migrations in production; document manual reverse-DDL
  steps in PR reviews for disposable development databases only.
- Do not put unapproved seed data (categories, Jimma boundary polygons, heritage
  places, or test users) into structural DDL migrations.
