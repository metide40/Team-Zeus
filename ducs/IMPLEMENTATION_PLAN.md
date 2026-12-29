# EchoMap Jimma — Implementation Plan & Task Checklist

**Target:** MVP v1.0 Jimma City pilot — Q1 2027  
**Status:** Planning; update statuses only with evidence.

## 1. Task status and priority

Statuses:
- `[ ]` Not started
- `[-]` In progress
- `[x]` Completed
- `[!]` Blocked
- `[?]` Decision required

Priorities:
- **P0:** Required for core MVP.
- **P1:** Important for pilot completeness.
- **P2:** Future enhancement.

## 2. Phase 0 — Product validation and decisions

### All developers; Chara coordinates
- [ ] P0 Conduct interviews/surveys with Jimma residents, students and community leaders.
- [ ] P0 Validate the three core product categories and common problem subcategories.
- [ ] P0 Validate user expectations around reporting and official municipal status.
- [ ] P0 Identify initial pilot neighborhoods and realistic operating boundaries.
- [ ] P0 Obtain or prepare a credible Jimma City boundary polygon and document provenance.
- [ ] P0 Review privacy, safety, moderation and data retention policy.
- [ ] P1 Validate language priorities: Afaan Oromoo, Amharic and English.
- [ ] P1 Validate initial heritage entries and source/attribution.

Exit criteria: PRD and unresolved decisions reviewed by team and mentor.

## 3. Phase 1 — Three repository foundation

### Chara — Backend
- [ ] P0 Create `echomap-jimma-backend` repository.
- [ ] P0 Configure TypeScript, lint, formatting, tests and build.
- [ ] P0 Add README, `.gitignore`, `.env.example`, license decision and contribution guide.
- [ ] P0 Add CI for lint, typecheck, tests and build.
- [ ] P0 Create backend application skeleton and health endpoint.
- [ ] P0 Configure PostgreSQL/PostGIS development environment.

### Adil — Frontend
- [ ] P0 Create `echomap-jimma-frontend` repository.
- [ ] P0 Configure React, TypeScript, Vite, lint, formatting and tests.
- [ ] P0 Add README, `.gitignore`, `.env.example` and CI.
- [ ] P0 Create application shell and API client configuration.

### Muaz — Dashboard
- [ ] P0 Create `echomap-jimma-dashboard` repository.
- [ ] P0 Configure React, TypeScript, Vite, lint, formatting and tests.
- [ ] P0 Add README, `.gitignore`, `.env.example` and CI.
- [ ] P0 Create protected dashboard shell and API client configuration.

Exit criteria: all three repositories build independently and can be deployed independently.

## 4. Phase 2 — Contracts, data model and design

### Chara
- [-] P0 Define OpenAPI baseline and versioning policy (`swagger.ts` aligned with `Q-03` cookie-session model; endpoint specs still pending).
- [x] P0 Define user, pin, photo, confirmation, feedback, status history, flag and audit entities (`ducs/DATABASE_SCHEMA_DESIGN.md` aligned with approved Phase 2 decisions).
- [x] P0 Create initial database foundation migrations and spatial indexes (8 migration files / 11 tables applied and verified in **local development** PostgreSQL 18 + PostGIS 3.7.0; **staging/production NOT yet applied**).
- [ ] P0 Implement additive migrations for approved Phase 2 decisions (`auth_sessions`, email verification token storage, `pins.duplicate_of_pin_id`, `D-STAT` type/status combination `CHECK` constraint replacing/supplementing current `chk_pins_administrative_status`, and `D-EDIT-VERIFY` Option B verification rounds: `pin_verification_rounds` + `pin_confirmations.verification_round_id` + per-round uniqueness).
  - *Live local DB finding:* `chk_pins_administrative_status` currently allows all four statuses (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED`) for every pin type; a future additive migration and matching backend validation are required to enforce `D-STAT`.
  - *Live local DB finding:* `pin_confirmations` currently enforces `UNIQUE (pin_id, user_id)`, which must evolve additively to per-round uniqueness (`UNIQUE (verification_round_id, user_id)`) for `D-EDIT-VERIFY` Option B.
- [ ] P0 Implement Jimma boundary validation once source geometry is approved (`Q-01`).
- [-] P0 Define error envelope, pagination and common DTOs (envelope documented in `API_CONTRACT.md`; full DTOs and health-endpoint alignment still pending).
- [-] P0 Publish API contract to both frontend owners (contract reconciled with approved Phase 2 decisions; final endpoint review, duplicate link/unlink path, and audit-log scope still pending).

### Adil
- [ ] P0 Define public navigation and core screen flows.
- [ ] P0 Wireframe map, list, pin detail, submission and heritage pages.
- [ ] P1 Define responsive and accessible map interactions.

### Muaz
- [ ] P0 Define dashboard navigation and role-protected screen flows.
- [ ] P0 Wireframe overview, moderation queue, pin review and status action.
- [ ] P1 Define user management, audit and analytics views.

Exit criteria: Approved Phase 2 decisions reflected in docs/OpenAPI, remaining additive schema migrations and contract gaps resolved (`auth_sessions`, verification tokens, `duplicate_of_pin_id`, `D-STAT` constraint, `D-EDIT-VERIFY` Option B verification-round schema, duplicate link/unlink paths, moderator audit-log scope, email delivery plan), and key UX flows reviewed before starting Phase 3 Backend Core.

## 5. Phase 3 — Backend core

> **Entry gate:** Do not begin Phase 3 implementation until the aligned API contract, OpenAPI baseline, and remaining Phase 2 design prerequisites (additive migration specs for `auth_sessions`, verification tokens, `duplicate_of_pin_id`, `D-STAT` constraint, and `D-EDIT-VERIFY` Option B verification-round schema; exact duplicate link/unlink path; moderator audit-log scope) are reviewed.

### Chara — P0
- [ ] Auth registration/login/logout/server-side `HttpOnly` cookie session lifecycle + CSRF (`Q-03`).
- [ ] Argon2id password hashing and validation.
- [ ] Email verification flow, single-use expiring tokens, rate limiting, and pre-verification access gates (`Q-04`).
- [ ] Backend RBAC middleware (Moderator vs Admin boundaries per `Q-08`) and resource-level authorization.
- [ ] Pin create/list/detail/owner-edit endpoints (`Q-07`) with material edit re-verification (`D-EDIT-VERIFY`).
- [ ] Category/type validation and type-specific administrative statuses (`D-STAT`).
- [ ] Spatial viewport queries and Jimma boundary checks (`Q-01`).
- [ ] Optional media upload (supporting client-side camera capture via same pipeline), file validation, EXIF stripping, private originals, and safe public variants (`Q-05`, `Q-11`).
- [ ] Confirmation quorum (`3` distinct eligible verified residents, configurable, `Q-06`), current-round removal recalculation (`UNCONFIRMED` if below quorum, retain `COMMUNITY_CONFIRMED` if still satisfied; closed rounds unaffected; `administrative_status` unchanged), and progress feedback endpoints.
- [ ] Administrative status transitions and immutable status history.
- [ ] Flags and moderation actions.
- [ ] Account anonymization (not hard deletion), session revocation, and sign-in blocking (`Q-14`).
- [ ] Audit logs for privileged actions.
- [ ] Rate limiting and centralized error handling.
- [ ] Unit and integration tests for critical business rules.

### Chara — P1
- [ ] Nearby duplicate candidate detection.
- [ ] Link/merge duplicate reports with audit trail.
- [ ] Heritage contribution workflow.
- [ ] Community update expiry/archive behavior.
- [ ] In-app notification service and endpoints.
- [ ] Basic admin metrics endpoints.

Exit criteria: all P0 API flows are documented and covered by tests.

## 6. Phase 4 — Frontend user application

### Adil — P0
- [ ] Public landing/map experience.
- [ ] Leaflet map and marker rendering.
- [ ] Map viewport queries and marker clustering.
- [ ] Category and status filters.
- [ ] List/feed alternative.
- [ ] Pin detail drawer/page and status history.
- [ ] Registration/login/profile integration.
- [ ] Pin creation wizard and GPS/manual location selection.
- [ ] Client-side photo compression and upload.
- [ ] Community confirmation and progress feedback.
- [ ] Heritage discovery and curated place detail.
- [ ] Flag/report content interaction.
- [ ] Loading, empty, error, retry and slow-network states.

### Adil — P1
- [ ] Search and neighborhood filtering.
- [ ] Nearby duplicate warning/support-existing UI.
- [ ] Localization framework and initial language translations.
- [ ] In-app notification center.

Exit criteria: resident can complete Explore → Create → View → Confirm/Feedback using real Backend APIs.

## 7. Phase 5 — Admin Dashboard

### Muaz — P0
- [ ] Dashboard authentication against shared Backend.
- [ ] Protected route/navigation handling based on role.
- [ ] Overview page with basic counts.
- [ ] Flag/moderation queue.
- [ ] Pin inspection and evidence display.
- [ ] Flag review actions.
- [ ] Hide/restore/remove content actions according to permissions.
- [ ] Administrative status update with required reason.
- [ ] Display status history and actor/source.

### Muaz — P1
- [ ] User search and account status view.
- [ ] Admin-only role management.
- [ ] Heritage contribution review.
- [ ] Community update moderation.
- [ ] Audit log search.
- [ ] Basic analytics and filters.

Exit criteria: moderator/admin can perform permitted actions through the Dashboard and every privileged action is enforced and audited by Backend.

## 8. Phase 6 — Integration and quality

### All developers
- [ ] P0 Connect both clients to the same Backend API.
- [ ] P0 Test CORS and environment configuration for both clients.
- [ ] P0 Test public browsing and authenticated user flows.
- [ ] P0 Test role-based Dashboard access and direct API authorization.
- [ ] P0 Test duplicate/self-vote and repeated-vote edge cases.
- [ ] P0 Test community feedback does not automatically resolve a problem.
- [ ] P0 Test admin status change reason and audit history.
- [ ] P0 Test upload size/type validation and EXIF stripping.
- [ ] P0 Test map bounds and out-of-area rejection.
- [ ] P0 Test mobile layouts and representative low-bandwidth behavior.
- [ ] P0 Test accessibility and list alternative to map.
- [ ] P1 Test localization and notification workflows.
- [ ] P0 Fix release-blocking bugs.

## 9. Phase 7 — Seed data and pilot preparation

### Chara
- [ ] Seed only validated heritage locations and categories.
- [ ] Prepare safe test accounts/roles in non-production.
- [ ] Configure backups, logs, health checks and monitoring.

### Adil
- [ ] Verify map behavior and public content presentation.
- [ ] Validate map attribution and tile provider policy.

### Muaz
- [ ] Validate moderator/admin workflows with test cases.
- [ ] Prepare moderation guidance and operator notes.

### All + Meti
- [ ] Run a small usability test with target Jimma users.
- [ ] Review report quality, duplicate handling and moderation process.
- [ ] Confirm support/contact and incident escalation process.

## 10. Phase 8 — Release

- [ ] P0 Deploy Backend, Frontend and Dashboard separately over HTTPS.
- [ ] P0 Confirm both clients use the same production API.
- [ ] P0 Run migrations and verify backup.
- [ ] P0 Run smoke tests for critical journeys.
- [ ] P0 Verify CORS, RBAC, secrets and rate limits.
- [ ] P0 Verify no test data or credentials are exposed.
- [ ] P0 Publish user privacy and moderation information.
- [ ] P0 Document rollback and incident response.
- [ ] P0 Mentor Meti reviews release evidence.
- [ ] P0 Tag `v1.0.0` after approval.

## 11. Suggested milestones

| Milestone | Outcome |
|---|---|
| `v0.1.0` | Three repositories, CI, database foundation and API contract |
| `v0.2.0` | Auth, pin APIs, map and initial user submission |
| `v0.3.0` | Verification/progress logic, Dashboard moderation and real integration |
| `v0.4.0` | Heritage content, security hardening, mobile QA and pilot testing |
| `v1.0.0` | Production-ready pilot MVP, documentation and mentor sign-off |

Dates should be agreed by the team after the initial research and repo setup; do not treat these milestones as proof of completion.

## 12. Definition of Done

A task is done only when:
- Requirements and acceptance criteria are satisfied.
- Implementation is complete and reviewed.
- Relevant tests pass.
- Security and authorization implications are checked.
- API/UX documentation is updated.
- The work is merged through a pull request.
- The relevant repository builds successfully.
- Evidence is attached to the issue/PR.
- This checklist reflects the true status.
