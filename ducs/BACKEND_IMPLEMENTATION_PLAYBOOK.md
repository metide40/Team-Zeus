# EchoMap Jimma — Backend Implementation Playbook

**Project:** EchoMap Jimma
**Document:** Backend Implementation Playbook
**Version:** 1.0
**Status:** Proposed — requires team approval
**Owner:** Backend — Chera (Lucky)
**Implementation assistant:** Claude
**API Base Path:** `/api/v1`

---

## 1. Purpose

This playbook defines how the EchoMap Jimma backend will be implemented
through controlled, independently reviewable phases.

It establishes:

- Backend architecture and engineering conventions.
- Module responsibilities and boundaries.
- API implementation ownership.
- Database implementation principles.
- Authentication and authorization requirements.
- Phase-specific deliverables and acceptance criteria.
- Testing and verification requirements.
- Git workflow and commit conventions.
- Claude implementation and reporting instructions.

The objective is to deliver a maintainable, secure, testable backend that
supports both the Resident Frontend and Admin Dashboard.

This playbook must be used together with:

1. `ducs/BACKEND_MODULE_INVENTORY.md`
2. `ducs/API_CONTRACT.md`
3. `README.md`
4. This implementation playbook.

If documents conflict, Claude must identify the conflict and request a
decision instead of independently changing an approved requirement.

---

## 2. Project Technology Stack

### 2.1 Existing backend technologies

| Area                 | Technology           |
| -------------------- | -------------------- |
| Runtime              | Node.js              |
| Language             | TypeScript           |
| Backend framework    | Express 5            |
| Module system        | CommonJS             |
| Database             | PostgreSQL 18        |
| Geospatial extension | PostGIS 3.7          |
| Database driver      | node-postgres (`pg`) |
| API documentation    | Swagger / OpenAPI    |
| Development runner   | tsx                  |
| Compiler             | TypeScript           |
| API base path        | `/api/v1`            |

### 2.2 Existing project structure

The repository is a monorepo containing:

- `apps/web`
- `apps/mobile`
- `backend`
- `ducs`

Backend implementation must not unnecessarily modify frontend or mobile
applications.

### 2.3 Existing backend entry points

- `backend/src/app.ts`: Express application configuration.
- `backend/src/server.ts`: Local server startup and shutdown.
- `backend/src/config/database.ts`: PostgreSQL connection pool.
- `backend/src/config/swagger.ts`: OpenAPI configuration.

Preserve existing working functionality while extending the architecture.

---

## 3. Architecture Principles

### 3.1 Modular monolith

EchoMap will initially use a modular monolithic backend.

Each business module owns its routes, controllers, services, repositories,
validation schemas, and module-specific types.

Modules must have clear responsibilities and should not access another
module's database implementation directly.

### 3.2 Separation of responsibilities

| Layer        | Responsibility                                        |
| ------------ | ----------------------------------------------------- |
| Routes       | Define endpoints and middleware composition           |
| Controllers  | Handle HTTP requests and responses                    |
| Services     | Implement business rules and workflows                |
| Repositories | Perform database operations                           |
| Validators   | Validate request parameters and payloads              |
| Middleware   | Authentication, authorization, validation, and errors |
| Types        | Define shared and module-specific TypeScript types    |
| Config       | Manage application and infrastructure configuration   |

Controllers must not contain complex business logic or raw database queries.

### 3.3 Proposed folder structure

```text
backend/src/
├── config/
│   ├── database.ts
│   ├── env.ts
│   └── swagger.ts
│
├── middleware/
│   ├── auth.middleware.ts
│   ├── rbac.middleware.ts
│   ├── validation.middleware.ts
│   └── error.middleware.ts
│
├── modules/
│   ├── auth/
│   │   ├── auth.routes.ts
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.repository.ts
│   │   ├── auth.validation.ts
│   │   └── auth.types.ts
│   │
│   ├── users/
│   ├── reports/
│   │   └── features/
│   │       ├── categories/
│   │       ├── locations/
│   │       ├── media/
│   │       ├── confirmations/
│   │       ├── feedback/
│   │       ├── status-history/
│   │       ├── heritage/
│   │       └── community-updates/
│   │
│   ├── moderation/
│   ├── notifications/
│   ├── dashboard/
│   ├── audit/
│   └── system/
│
├── routes/
│   └── index.ts
│
├── services/
│   └── storage/
│
├── utils/
├── types/
├── app.ts
└── server.ts

backend/
├── migrations/
├── tests/
│   ├── unit/
│   ├── integration/
│   └── api/
├── package.json
└── tsconfig.json

```

This is the target architecture, not permission to create every file
immediately. Each phase should introduce only the structure it needs.

## 4. Functional Module Ownership

The backend contains eight main functional modules.

Module

Main responsibility

Auth

Registration, login, sessions, token management

Users

Profiles, roles, permissions, account management

Reports

Pins, locations, categories, media, confirmations, feedback, heritage and community updates

Moderation

Flags, verification, review, approval, rejection, visibility

Notifications

Notification generation, delivery and read state

Dashboard

Administrative statistics and analytics

Audit

Administrative and important system activity records

System

Health checks, configuration and operational endpoints

### 4.1 Important ownership rules

    Reports owns the /pins API resource.

    The module name reports does not mean the API resource must be renamed.

    Roles and permissions belong to Users.

    Flags and administrative verification belong to Moderation.

    Administrative activity records belong to Audit.

    Dashboard consumes data from appropriate services and repositories.

    Status history must be preserved.

    Heritage and community updates must remain supported.

Do not remove existing functional requirements merely to simplify the
module structure.

## 5. API Contract Rules

### 5.1 Contract authority

ducs/API_CONTRACT.md is the primary API reference.

Claude must inspect the complete document before implementing an endpoint.

Do not invent endpoint names, HTTP methods, request fields, response fields,
or business rules.

If an endpoint is missing or ambiguous, document the issue for approval.

### 5.2 API conventions

    All application API endpoints use /api/v1.

    Use appropriate HTTP methods and status codes.

    Use UUID identifiers where specified by the data model.

    Use ISO 8601 UTC timestamps.

    Use consistent success and error response structures.

    Validate all externally supplied input.

    Do not expose private user information in public responses.

    Document implemented endpoints using OpenAPI annotations or an approved
    equivalent approach.

### 5.3 Existing API resources

The contract includes the following areas:

Authentication

    /auth/register

    /auth/login

    /auth/refresh

    /auth/logout

    /auth/me

Pins

    /pins

    /pins/:pinId

    Pin flags and nearby discovery.

Media

- /pins/:pinId/photos

Community participation

    Confirmations.

    Progress feedback.

Administration

    Overview.

    Flags.

    Pin visibility and administrative status.

    Audit logs.

    Users and roles.

    Heritage contributions.

Community and heritage

    Heritage places and contributions.

    /updates

Notifications

- Notification retrieval and read-state operations.

These are contract references, not a claim that the endpoints already exist.
Use the exact methods, parameters, and response definitions in
API_CONTRACT.md.

## 6. Database Architecture

### 6.1 Database principles

    PostgreSQL is the authoritative relational database.

    PostGIS provides geospatial functionality.

    Use version-controlled database migrations.

    Use UUID primary keys where appropriate.

    Define foreign keys and database constraints.

    Add indexes based on query patterns.

    Use spatial indexes for appropriate geographic columns.

    Use transactions for multi-step operations.

    Avoid SQL injection through parameterized queries.

    Keep database credentials outside source code.

### 6.2 Geospatial requirements

Review the existing project requirements before choosing geographic
column types or spatial reference systems.

The implementation must consider:

    Geographic coordinates and coordinate validation.

    Spatial indexing.

    Nearby pin discovery.

    Geographic filtering.

    Distance calculations.

    Appropriate coordinate reference systems.

    Geographic boundary validation.

Do not invent Jimma administrative boundary datasets or pilot-kebele
boundaries.

### 6.3 Migration requirements

Each schema change must be represented by a migration.

Migrations should:

    Be version controlled.

    Be repeatable in a fresh development database.

    Have a documented execution order.

    Include rollback instructions where practical.

    Preserve existing data during modifications.

Do not execute destructive schema changes against an existing database
without explicit approval.

### 6.4 Unresolved database decisions

Before implementation, identify and document decisions concerning:

    Final geographic boundaries.

    Pilot kebeles.

    Heritage data attribution.

    Data retention.

    Duplicate detection.

    Confirmation quorum.

    Media storage.

    Moderation history.

Do not silently convert proposed values into approved business rules.

## 7. Authentication and Authorization

### 7.1 Initial roles

The initial roles identified by the module inventory are:

    RESIDENT

    MODERATOR

    ADMIN

Do not add additional roles without approval.

### 7.2 Approved authentication & RBAC boundaries (`Q-03`, `Q-04`, `Q-08`, `Q-14`)

- **Server-side sessions (`Q-03`):** Opaque, cryptographically random tokens; store only token hashes in `auth_sessions` (**future additive migration — not yet implemented**); deliver via `HttpOnly` cookies with environment-appropriate `Secure` and `SameSite`; support expiration, rotation, and revocation (logout & account anonymization); require **CSRF protection** on state-changing cookie-authenticated requests. Do **not** use Bearer JWT/refresh-token as the primary authentication model.
- **Password hashing:** **Argon2id** (approved; cost parameters configurable).
- **Email verification (`Q-04`):** Required before normal authenticated platform actions. Users may register and log in before verifying. Single-use, expiring verification tokens + rate-limited verify/resend endpoints. Token storage table and email delivery provider/config are future implementation work (`users.email_verified_at` exists in Migration 2).
- **Moderator (`MODERATOR`) permissions (`Q-08`):** Review flags, hide/restore content, change administrative pin status, review heritage contributions, and link/unlink duplicate pins (`D-DUP`).
- **Admin-only (`ADMIN`) permissions (`Q-08`):** User management, role management, system configuration, and category management. Do **not** silently expand moderator privileges.
- **Open ambiguity:** Moderator audit-log visibility scope (`GET /admin/audit-logs`) and read-only category access remain to be specified.
- **Authorization enforcement:** Enforce RBAC and resource ownership in the backend; never trust frontend-only checks; record sensitive administrative actions in `audit_logs`.

### 7.3 Security requirements

    Argon2id password hashing (configurable cost parameters).

    Opaque server-side cookie sessions with hashed token storage and CSRF protection.

    Environment-based secrets.

    Request validation.

    Parameterized database queries.

    Appropriate CORS configuration (with credentials configured carefully for cookie auth).

    Appropriate security headers.

    Safe error responses.

    Rate limiting (including email verification and resend requests).

    No secrets in logs or Git.

Configurable parameters remaining open: session lifetime, cookie name/attributes, rotation/reuse-detection policy, token-hash parameters, CSRF mechanism/header name, and Argon2id cost parameters.

## 8. Business Rules That Must Be Preserved

The following rules are authoritative (see `ducs/DECISIONS_AND_OPEN_QUESTIONS.md`):

    Community confirmation quorum is APPROVED at 3 distinct eligible verified residents (Q-06), configurable via env (never hardcoded in SQL).

    Community confirmation is different from official verification and must never automatically change administrative status to RESOLVED.

    Pin creators cannot confirm their own pins; each eligible resident may confirm only once per verification round (D-EDIT-VERIFY Option B), and may confirm again in a later round after a material-edit reset.

    Only confirmations belonging to the current verification round count toward its configurable quorum of 3; previous rounds and confirmations are preserved as history and never count toward a new round.

    Community feedback does not automatically change administrative status.

    Administrative status changes require a reason, audit record, and pin_status_history entry.

    Type-specific administrative statuses (D-STAT): PROBLEM allows OPEN, IN_PROGRESS, RESOLVED, ARCHIVED; COMMUNITY_UPDATE and CULTURAL_PLACE allow OPEN, ARCHIVED. Visibility (PUBLIC, HIDDEN, REMOVED) is independent.

    Owner editing (Q-07): owners may edit title, description, category, location, and own photos (add/remove). Pin type is immutable after publication. Owners cannot edit administrative status, visibility/moderation decisions, or other residents' confirmations/feedback.

    Material edit re-verification (D-EDIT-VERIFY Option B): minor spelling/wording edits keep the current round and confirmations; material changes to location, category, or substantially changed description close the current round, open a new round, and reset community_verification_state to UNCONFIRMED without deleting prior rounds or confirmation rows (residents who confirmed previously may confirm again once in the new round; exact rule for "substantial" description change remains open).

    Duplicate workflow (D-DUP): suggest nearby possible duplicates before submission (configurable radius — no numeric radius approved); never auto-reject or auto-merge; moderators control link/unlink preserving originals, authorship, confirmations, and audit history.

    Account deletion (Q-14): anonymization, not hard deletion. Preserve historical relationships, revoke all active sessions, block future sign-in. Exact tombstone values, retention periods, and media/session purge policy remain open.

    Photo handling (Q-05): optional on pin creation; upload and client-side camera capture share one backend upload pipeline; validate actual file content/MIME type and size; strip EXIF metadata (especially GPS); generate safe public variants; never expose private originals publicly; use a storage-provider abstraction. Storage provider selection (Q-11) remains open.

    A moderator does not automatically have administrator permissions (Q-08).

    Geographic boundaries must be validated before boundary enforcement (Q-01).

    Notification channels and priorities remain open (Q-13).

    External municipal integration is outside the confirmed MVP scope (D-12).

### 8.1 Approved Phase 2 Module Implementation Requirements & Acceptance Criteria

| Module | Implementation requirements & acceptance criteria | Dependencies / open parameters |
| --- | --- | --- |
| **Auth** (`sessions`, `CSRF`, `Argon2id`) | Hash passwords with Argon2id; issue opaque random session tokens stored only as hashes in `auth_sessions`; set `HttpOnly` cookie with env-appropriate `Secure`/`SameSite`; enforce CSRF on state-changing requests; rotate/expire/revoke sessions (including logout & account deletion). Reject Bearer JWT as primary auth. | Requires additive `create_auth_sessions.sql` migration. Open: TTLs, cookie name/attrs, rotation/reuse policy, token-hash & Argon2id params, CSRF mechanism. |
| **Auth / Users** (Email Verification — `Q-04`) | Allow register/login before verification; block normal authenticated actions until `email_verified_at IS NOT NULL`; allow register, login, verify, resend, logout pre-verification; use single-use expiring hashed tokens; rate-limit verify & resend. | Requires additive verification-token migration & email delivery provider/config before launch. Open: token TTL & rate-limit values. |
| **Users** (Account Anonymization — `Q-14`) | Anonymize PII rather than hard-deleting `users`; preserve `pins`, `pin_confirmations`, `pin_status_history`, and `audit_logs`; revoke all active `auth_sessions`; block sign-in for anonymized accounts. | Open: exact anonymized field values, retention periods, photo/session metadata purge policy. |
| **Users / Moderation** (RBAC — `Q-08`) | Enforce `MODERATOR` (flags, hide/restore, admin pin status, heritage review, duplicate link/unlink) vs `ADMIN`-only (user management, role management, system config, category management) on every endpoint; write `audit_logs`. | Open: moderator `audit_logs` visibility scope and read-only category access. |
| **Reports** (`pins` — `Q-07`, `D-STAT`, `D-EDIT-VERIFY` Option B) | Restrict owner `PATCH /pins/:pinId` to `title`, `description`, `category`, location, and own photos; keep `type` immutable; validate changed location against active boundary (`Q-01`); make category/location edits identifiable for moderator review; enforce type-specific statuses (`D-STAT`); on material edit, transactionally close current verification round, open next round, and reset `community_verification_state` to `UNCONFIRMED` without deleting prior rounds/`pin_confirmations` rows; log edits & re-verification in `audit_logs`. | Requires additive `D-STAT` type/status `CHECK` constraint on `pins` and additive `D-EDIT-VERIFY` verification-round migration (`pin_verification_rounds`). Open: exact rule for "substantial" description change; status transition graph (`D-STAT`). |
| **Reports** (`confirmations` — `Q-06`, `D-EDIT-VERIFY` Option B) | Confirmations apply to the pin's **current** verification round; transactionally verify eligible verified resident (`email_verified_at IS NOT NULL`), reject self-confirmation and duplicate confirmation **within the same round**, allow prior-round confirmers to confirm again in a new round, count only current-round eligible confirmations against configurable quorum (default `3`), update `community_verification_state` atomically, never set `administrative_status = 'RESOLVED'`. On removal from the current round (`DELETE /pins/:pinId/confirmations/me`), recalculate current-round eligible confirmations: set `UNCONFIRMED` if below quorum, retain `COMMUNITY_CONFIRMED` if still satisfied; never let closed-round confirmations affect current state, never change `administrative_status`, and preserve verification-round/audit history. | Requires additive `pin_verification_rounds` + `pin_confirmations.verification_round_id` migration replacing `UNIQUE (pin_id, user_id)` with `UNIQUE (verification_round_id, user_id)`. Open: whether confirmations from **closed** rounds may be deleted. |
| **Reports** (`media` — `Q-05`) | Optional photo upload on pin creation; client-side camera capture submits to the same `POST /pins/:pinId/photos` pipeline; validate actual file content/MIME type & size; strip EXIF (GPS); generate safe public variants; keep originals private; use storage-provider abstraction. | Open: storage provider (`Q-11`), MIME allowlist, max file size, variant specs. |
| **Reports / Moderation** (Duplicates — `D-DUP`) | `GET /pins/nearby` suggests candidate duplicates with configurable radius; never auto-reject/auto-merge; moderators link/unlink canonical pin while preserving originals, authorship, confirmations, and `audit_logs`. | Requires additive `pins.duplicate_of_pin_id` migration & finalized link/unlink API endpoint path. Open: numeric radius & time window. |
| **Audit** (History Preservation) | Append-only `audit_logs` and `pin_status_history` recording actor, role snapshot, reason, and redacted snapshots for status/visibility/role/duplicate/material-edit/re-verification/anonymization events. | Enforceable append-only requires separate DB roles (`D-ROLES`). |

## 9. Phase-Based Implementation Roadmap

Every phase must be implemented, tested, reported, and reviewed separately.

A phase must not automatically authorize work on the next phase.

### Phase 0 — Architecture and implementation preparation

Objective: Establish the approved implementation blueprint.

Tasks:

    Inspect the complete API contract.

    Inspect the backend module inventory.

    Inspect existing backend source files.

    Map API endpoints to their owning modules.

    Identify database entities and relationships.

    Document authentication and authorization boundaries.

    Identify unresolved architectural decisions.

    Define the testing strategy.

    Confirm the proposed folder structure.

Deliverables:

    Backend architecture blueprint.

    Module-to-endpoint mapping.

    Database entity and relationship proposal.

    Security and RBAC design.

    Open decisions register.

    Implementation dependency map.

Acceptance checklist:

Existing repository state inspected.
All API contract sections reviewed.
Every contracted endpoint mapped to a module.
Database entities and relationships documented.
Security boundaries documented.
Unresolved decisions clearly identified.
No business feature implementation performed.

    Team approval obtained.

Proposed commit:
docs(backend): define backend implementation architecture

### Phase 1 — Backend foundation

Objective: Establish the modular backend foundation.

Tasks:

    Introduce the approved folder structure.

    Establish centralized application configuration.

    Introduce environment validation.

    Establish centralized route registration.

    Configure shared middleware foundations.

    Preserve existing health endpoints.

    Preserve Swagger documentation.

    Configure error handling foundations.

    Establish testing infrastructure.

Deliverables:

    Modular backend skeleton.

    Environment configuration.

    Central route registry.

    Shared middleware foundation.

    Working health endpoints.

    Working Swagger documentation.

Acceptance checklist:

Existing endpoints remain functional.
Application starts successfully.
TypeScript typecheck passes.
Build passes.
Test infrastructure works.
No credentials are committed.
No future business features implemented.

    Existing behavior is not unnecessarily broken.

Proposed commit:
feat(backend): establish modular backend foundation

### Phase 2 — Database and data model

Objective: Implement the approved relational and geospatial data model.

Tasks:

    Create migration infrastructure.

    Implement approved core tables.

    Define UUID primary keys.

    Define relationships and foreign keys.

    Implement approved enums and constraints.

    Configure PostGIS columns and indexes.

    Implement appropriate database indexes.

    Define seed-data strategy.

    Document migration and rollback procedures.

Deliverables:

    Version-controlled migrations.

    Database relationship documentation.

    Verified PostGIS setup.

    Migration execution instructions.

Acceptance checklist:

Migrations run against a fresh database.
Foreign keys work correctly.
Constraints are verified.
Spatial indexes are created where required.
Database relationships match the approved model.
Migration rollback is tested where supported.
Existing data is not destroyed.

    No unapproved business assumptions introduced.

Proposed commit:
feat(database): implement PostgreSQL and PostGIS data model

### Phase 3 — Shared backend infrastructure

Objective: Implement reusable application infrastructure.

Tasks:

    Standardize API response handling.

    Implement centralized error handling.

    Implement request validation.

    Implement shared types and utilities.

    Establish repository and service conventions.

    Establish transaction handling.

    Establish authentication and RBAC middleware foundations.

    Implement relevant middleware tests.

Deliverables:

    Shared middleware.

    Validation infrastructure.

    Common response and error handling.

    Reusable database access patterns.

Acceptance checklist:

Validation rejects invalid requests.
Errors use the agreed response format.
Database errors are handled safely.
Transactions work correctly.
Middleware tests pass.

    Existing health endpoints still work.

Proposed commit:
feat(backend): add shared middleware and infrastructure

### Phase 4 — Authentication and users

Objective: Implement secure authentication and user management.

Tasks:

    Implement registration.

    Implement login.

    Implement token/session management.

    Implement refresh and logout behavior.

    Implement current-user retrieval.

    Implement user profile operations.

    Implement role and permission enforcement.

    Add authorization tests.

Deliverables:

    Authentication APIs.

    User-management APIs.

    Secure password and session handling.

    RBAC enforcement.

Acceptance checklist:

Passwords are securely hashed.
Invalid credentials are rejected.
Protected routes require authentication.
Token expiration is handled.
Refresh and logout follow the approved design.
Role restrictions are tested.
Unauthorized users cannot access administrative operations.

    Sensitive user data is not exposed.

Proposed commit:
feat(auth): implement authentication and user management

### Phase 5 — Reports and pin management

Objective: Implement core community reporting functionality.

Tasks:

    Implement pin creation.

    Implement pin retrieval.

    Implement pin updates where permitted.

    Implement categories.

    Implement location handling.

    Implement nearby and geographic queries.

    Implement community confirmations.

    Implement progress feedback.

    Implement appropriate status-history handling.

Deliverables:

    Pin APIs.

    Geographic discovery functionality.

    Community confirmation functionality.

    Progress feedback functionality.

Acceptance checklist:

Pin data matches the approved contract.
Geographic input is validated.
Nearby queries use appropriate spatial operations.
Access rules are enforced.
Community confirmation is distinct from official verification.
Feedback does not automatically modify administrative status.
Status history is preserved.

    Relevant API and integration tests pass.

Proposed commit:
feat(reports): implement pin and community reporting APIs

### Phase 6 — Media management

Objective: Implement secure report media handling.

Tasks:

    Define storage abstraction.

    Integrate the approved storage provider.

    Implement upload validation.

    Implement file type and size restrictions.

    Remove EXIF metadata.

    Implement photo deletion rules.

    Handle storage failures safely.

Deliverables:

    Media upload and deletion APIs.

    Storage service.

    Media validation and processing.

Acceptance checklist:

Only approved file types are accepted.
Upload size limits are enforced.
EXIF metadata is removed.
Unauthorized deletion is prevented.
Storage failures are handled.
No provider secrets are committed.

    Media tests pass.

Proposed commit:
feat(media): implement secure report media management

### Phase 7 — Heritage and community updates

Objective: Implement heritage and community content functionality.

Tasks:

    Implement heritage place operations.

    Implement heritage contributions.

    Implement contribution review integration.

    Implement community updates.

    Apply visibility and ownership rules.

    Preserve attribution information.

Deliverables:

    Heritage APIs.

    Community update APIs.

    Contribution workflow.

Acceptance checklist:

Heritage records follow the approved model.
Contributions preserve relevant attribution.
Unauthorized edits are prevented.
Review requirements are enforced.
Community updates follow visibility rules.

    API and integration tests pass.

Proposed commit:
feat(community): implement heritage and community updates

### Phase 8 — Moderation and audit

Objective: Implement administrative review and accountability.

Tasks:

    Implement flags.

    Implement moderation queues.

    Implement review and resolution workflows.

    Implement verification operations.

    Implement administrative visibility changes.

    Implement administrative status changes.

    Record audit events.

    Preserve status history.

Deliverables:

    Moderation APIs.

    Audit recording infrastructure.

    Administrative workflow enforcement.

Acceptance checklist:

Moderator and administrator permissions are distinguished.
Unauthorized operations are rejected.
Administrative status changes require reasons.
Audit records are generated.
Relevant history is preserved.
Community confirmation does not replace official verification.

    Moderation tests pass.

Proposed commit:
feat(moderation): implement moderation and audit workflows

### Phase 9 — Dashboard and notifications

Objective: Implement dashboard-facing data and notifications.

Tasks:

    Implement dashboard overview.

    Implement approved analytics and statistics.

    Implement notification generation.

    Implement notification retrieval.

    Implement read-state operations.

    Enforce role-aware access to dashboard information.

Deliverables:

    Dashboard APIs.

    Notification APIs.

    Notification management logic.

Acceptance checklist:

Dashboard endpoints require appropriate permissions.
Aggregated statistics are accurate.
Users access only their permitted notifications.
Read-state changes are persisted.
Notification failures are handled.

    Relevant tests pass.

Proposed commit:
feat(dashboard): implement dashboard and notification APIs

### Phase 10 — Integration and release readiness

Objective: Verify the complete backend before integration and release.

Tasks:

    Review all API contract implementations.

    Complete OpenAPI documentation.

    Run complete unit tests.

    Run integration tests.

    Run authorization and security tests.

    Verify database migrations.

    Review performance and query patterns.

    Verify frontend and dashboard API compatibility.

    Review environment configuration.

    Document deployment requirements.

Deliverables:

    Complete test report.

    Updated API documentation.

    Security review report.

    Integration readiness report.

    Release checklist.

Acceptance checklist:

All contracted endpoints are implemented or explicitly deferred.
TypeScript typecheck passes.
Production build passes.
Unit tests pass.
Integration tests pass.
Authorization tests pass.
Database migrations are verified.
API documentation is accurate.
No secrets are committed.
Known limitations are documented.

    Team approval obtained.

Proposed commit:
test(backend): complete integration and release readiness

## 10. Testing Strategy

### 10.1 Unit tests

Test isolated business logic, validators, services, and utilities.

### 10.2 Integration tests

Test interactions between:

    Services and repositories.

    Repositories and PostgreSQL.

    Middleware and route handlers.

    Database transactions.

    Authentication and authorization.

### 10.3 API tests

Verify:

    HTTP methods and paths.

    Request validation.

    Response structure.

    HTTP status codes.

    Authentication.

    Authorization.

    Error handling.

### 10.4 Required verification commands

Use scripts that actually exist in backend/package.json.

Expected checks include:

npm --prefix backend run typecheck
npm --prefix backend run build
npm --prefix backend test

If a script does not exist, report that fact and request approval to
introduce the appropriate tooling.

Never report a test as passing unless it was actually executed successfully.

## 11. Git Workflow

### 11.1 Branch conventions

Use descriptive feature branches.

Examples:

    feat/backend-foundation

    feat/database-data-model

    feat/auth-users

    feat/reports-api

Do not switch, delete, reset, or overwrite the user's current branch
without explicit approval.

### 11.2 Commit conventions

Follow Conventional Commits:

type(scope): description

Use the phase-specific commit messages in this playbook.

### 11.3 Commit restrictions

Claude must not:

    Commit automatically.

    Push automatically.

    Force-push.

    Amend existing commits.

    Reset the working tree.

    Delete untracked files.

    Execute destructive Git commands.

Claude may recommend a commit message and provide a summary of changes.

The user decides when to stage and commit.

## 12. Mandatory Claude Instructions

Claude must follow these instructions for every implementation task.

### 12.1 Repository safety

    Inspect the current branch and Git status before editing.

    Inspect existing relevant files before changing them.

    Preserve all existing user changes.

    Never assume a clean working tree.

    Never delete, reset, clean, or overwrite files without approval.

    Never modify unrelated frontend or mobile functionality.

### 12.2 Scope control

    Implement only the assigned phase.

    Do not start future phases.

    Do not introduce unnecessary dependencies.

    Do not invent API requirements.

    Do not invent business rules.

    Document unresolved questions.

    Request approval before changing architectural decisions.

### 12.3 Code quality

    Use TypeScript consistently.

    Follow strict compiler settings.

    Keep controllers thin.

    Keep business logic in services.

    Keep database access in repositories.

    Validate external input.

    Use parameterized SQL.

    Handle errors centrally.

    Keep modules cohesive.

    Add tests for new behavior.

### 12.4 Security

    Never hardcode credentials.

    Never expose secrets in logs.

    Never trust frontend authorization.

    Enforce resource ownership.

    Use secure password hashing.

    Protect administrative operations.

    Avoid leaking internal stack traces.

    Use safe database operations.

### 12.5 Documentation

Update relevant documentation whenever implementation changes:

    API documentation.

    Database documentation.

    Environment examples.

    Relevant module documentation.

    Testing instructions.

Do not claim that a feature is implemented merely because it appears
in documentation.

## 13. Mandatory Phase Completion Report

At the end of every phase, Claude must provide this report.
Phase identification

    Phase number:

    Phase name:

    Current branch:

    Starting commit:

1. Implementation summary

List the functionality implemented during this phase. 2. Files changed

Separate files into:

    New files.

    Modified files.

    Deleted files.

Explain every deletion. 3. Tests and verification

Report actual results for:

    TypeScript typecheck.

    Build.

    Unit tests.

    Integration tests.

    API tests.

    Database checks where applicable.

Include commands and relevant output. 4. Acceptance criteria

Mark each criterion:

    PASS

    FAIL

    BLOCKED

    NOT APPLICABLE

Provide evidence for each result. 5. Security review

Explain relevant authentication, authorization, validation, and data
protection behavior. 6. Known issues and open decisions

List unresolved defects, assumptions, and decisions requiring approval. 7. Git summary

    Branch.

    Changed files.

    Proposed commit message.

    Confirmation that no unauthorized commit or push occurred.

8. Final phase status

Choose exactly one:

    READY FOR REVIEW

    BLOCKED

    INCOMPLETE

A phase is not approved merely because Claude reports READY FOR REVIEW.

## 14. Phase Approval Gates

The implementation workflow is:

    The team approves the phase specification.

    Claude implements the assigned phase.

    Claude submits the mandatory completion report.

    The team inspects the code and Git diff.

    The team runs required verification commands.

    Defects are returned to Claude for correction.

    The team approves the phase.

    The user commits the approved changes.

    The next phase may begin.

No phase may silently absorb unfinished work from another phase.

## 15. Master Prompt for Claude

Use the following instructions when beginning a Claude implementation session.

You are the backend implementation engineer for EchoMap Jimma.

You are working in an existing monorepo. Your responsibility is to
implement only the phase explicitly assigned by the project team.

Before implementation:

    Inspect the repository and current Git status.

    Read README.md.

    Read ducs/BACKEND_MODULE_INVENTORY.md.

    Read ducs/API_CONTRACT.md.

    Read ducs/BACKEND_IMPLEMENTATION_PLAYBOOK.md.

    Inspect the relevant existing backend source files.

    Identify existing changes that must be preserved.

Technical constraints:

    TypeScript.

    Express 5.

    CommonJS.

    PostgreSQL 18.

    PostGIS.

    Existing API prefix /api/v1.

    Modular monolith architecture.

Follow the module ownership and business rules in the approved documents.

Implement only the assigned phase.

Do not invent requirements or independently resolve important open
architectural decisions.

Do not delete, reset, overwrite, commit, or push existing work without
explicit authorization.

Write maintainable, secure, testable code.

Run the required checks and report their actual results.

At completion, submit the mandatory phase completion report.

If an implementation decision could affect another module, the database
contract, API compatibility, or security, stop and request approval.

Your objective is not to maximize the amount of code written. Your
objective is to deliver the approved phase correctly and safely.

## 16. Project Completion Definition

The backend will be considered ready for release review when:

    All approved functional modules are implemented.

    API behavior matches the approved contract.

    Database migrations are verified.

    Authentication and authorization are enforced.

    Geospatial functionality works correctly.

    Media handling follows approved security requirements.

    Administrative operations are auditable.

    Unit, integration, and API tests pass.

    Documentation reflects actual implementation.

    Known limitations are documented.

    The team approves the integration and release review.

Production readiness must not be claimed solely because the application
builds or starts successfully.

End of Backend Implementation Playbook
