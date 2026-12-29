# EchoMap Jimma — Product Decisions, Assumptions & Open Questions

This document prevents unresolved assumptions from silently becoming implementation requirements.

## 1. Decisions adopted in this consolidated plan

| ID | Decision | Reason |
|---|---|---|
| D-01 | Use three separate repositories: Backend, Frontend and Dashboard. | Clear codebase ownership and independent deployment. |
| D-02 | Frontend and Dashboard use the same Backend API and database. | One source of truth; no duplicate backend. |
| D-03 | Backend enforces all authentication, authorization and business rules. | Client-side role hiding is not security. |
| D-04 | MVP is a mobile-first web/PWA, not native store applications. | Aligns with initial scope. |
| D-05 | Three top-level pin types: Problem, Community Update, Cultural Place. | Aligns with the existing product concept. |
| D-06 | Separate community confirmation/progress feedback from administrative status. | A community vote cannot prove a real-world issue has been fixed. |
| D-07 | Only authorized moderator/admin actions can change administrative progress status. | Accountability and auditability. |
| D-08 | Status changes require a reason and an audit/history record. | Transparent moderation. |
| D-09 | Use PostgreSQL/PostGIS as the proposed geospatial database. | Supports spatial querying and indexes. |
| D-10 | Strip EXIF metadata server-side before public media delivery. | Protect user privacy. |
| D-11 | Backend owns OpenAPI; both clients consume it. | Prevent contract drift. |
| D-12 | No automated municipal ERP/dispatch integration in MVP. | Existing scope excludes it. |

## 2. Approved Phase 2 decisions (reviewed by Backend Lead & mentor)

These decisions are **authoritative** for documentation, schema additions, and Backend Core implementation. They supersede earlier provisional/open wording in this repository. Implementation parameters explicitly listed as open must **not** be invented or hardcoded.

| ID | Decision / Approved Policy | Status | Remaining open implementation details / dependencies |
|---|---|---|---|
| Q-03 | **Authentication — Server-side sessions.** Use opaque, cryptographically random session tokens; store only token hashes in the database; deliver via `HttpOnly` cookies with environment-appropriate `Secure` and `SameSite` attributes; support expiration, rotation, and revocation; implement CSRF protection; revoke sessions on logout and account deletion. Do **not** use Bearer JWT/refresh-token as the primary auth model. | **Approved** *(additive `auth_sessions` migration still pending)* | Session lifetime (idle/absolute TTL), exact cookie name/attributes, rotation/reuse-detection policy, token-hashing parameters (e.g., SHA-256 vs HMAC-SHA-256 + pepper), CSRF token mechanism/header name. |
| D-PWD | **Password hashing — Argon2id.** Use Argon2id for secure password hashing and verification. | **Approved** | Argon2id cost parameters (memory, iterations, parallelism) tuned for the deployment environment. |
| Q-04 | **Email verification — Required.** Users may register and log in before verifying their email, but unverified users cannot perform normal authenticated platform actions. Users may request a verification email again. Verification tokens must be single-use and expire; verification attempts and resend requests must be rate-limited. Registration, login, email verification, resend verification, and logout remain accessible as appropriate before verification. | **Approved** *(token storage & delivery infra pending)* | Email delivery provider and configuration (must be ready before launch); verification token table/schema (additive migration); token lifetime and rate-limit thresholds. *(Note: `users.email_verified_at` already exists in Migration 2.)* |
| Q-05 | **Photo handling — Optional upload & client-side camera capture.** Photos are optional when creating a pin. Users can upload existing photos or capture directly using a supported device camera; both use the same backend upload, validation, and processing pipeline. Validate actual file content/MIME type and file size; strip EXIF metadata (especially GPS coordinates); generate safe public image variants; never expose private originals publicly; use a storage-provider abstraction. | **Approved** *(storage provider still open — see Q-11)* | Storage provider selection (`Q-11`), allowed MIME allowlist, max file size, variant dimensions, signed-URL vs private-bucket delivery policy. Camera capture is client-side only (no separate backend camera API). |
| Q-06 | **Community confirmation quorum — 3 distinct eligible residents.** Pin creator cannot confirm their own pin. A user may confirm a given pin only once **per verification round** (`D-EDIT-VERIFY` Option B). Only verified and otherwise eligible resident accounts count, and only **current-round** confirmations count toward quorum. Quorum must be configurable (default `3`, not hardcoded in SQL). Reaching quorum must **not** automatically set administrative status to `RESOLVED`. Community verification state updates transactionally when the threshold is reached. **Confirmation removal (approved):** when a resident removes their confirmation from the current verification round, recalculate eligible confirmations in that round; if count falls below quorum, set `community_verification_state` to `UNCONFIRMED`; if quorum remains satisfied, retain `COMMUNITY_CONFIRMED`. Closed-round confirmations never affect current state, and removal never changes `administrative_status`. | **Approved** | Exact eligibility edge cases (e.g., suspended/deactivated users) and whether confirmations from **closed** rounds may be deleted (still open; historical verification-round and audit info must be preserved). |
| Q-07 | **Pin owner editing.** Owners may edit: title, description, category, location, and their own photos (add/remove). Owners may **not** edit: pin type (immutable after publication), administrative status, visibility/moderation decisions, other residents' confirmations, or other residents' progress feedback. Preserve audit history. Validate changed locations against the approved service boundary once available (`Q-01`). Category and location edits must be identifiable for moderator review. Significant edits trigger re-verification per `D-EDIT-VERIFY`. | **Approved** | Exact audit payload shape for owner edits and UI workflow for flagging category/location edits for moderator review. *(Separate from a user updating/deleting their own progress feedback via progress-feedback endpoints.)* |
| Q-08 | **Moderator vs Admin permissions.** Moderators may: review flags, hide and restore content, change administrative pin status, and review heritage contributions. Admins exclusively own: user management, role management, system configuration, and category management. | **Approved** | Ambiguity remains around **moderator audit-log visibility scope** (`GET /admin/audit-logs` currently says "Admin; limited Moderator" without defining the exact filter scope) and whether moderators have read-only access to categories. |
| Q-14 | **Account deletion — Anonymization, not hard deletion.** Anonymize the account while preserving necessary historical relationships (pins, confirmations, administrative status history, audit logs). Revoke all active sessions and prevent anonymized accounts from signing in again. | **Approved** | Exact anonymized field values (tombstone strategy), retention periods, and photo/session metadata purge policy (including `auth_sessions.user_agent` and `pin_photos` cleanup). |
| D-STAT | **Administrative pin statuses by pin type.** `PROBLEM`: `OPEN`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED`. `COMMUNITY_UPDATE`: `OPEN`, `ARCHIVED`. `CULTURAL_PLACE`: `OPEN`, `ARCHIVED`. Visibility (`PUBLIC`, `HIDDEN`, `REMOVED`) remains independent. Moderators may change administrative status per `Q-08`. Community confirmations never automatically set a problem to `RESOLVED`. | **Approved** *(DB constraint pending additive migration)* | Allowed status transition graph (e.g., whether `RESOLVED`/`ARCHIVED` can reopen) and whether non-`PROBLEM` pins always receive an initial `OPEN` row in `pin_status_history` (`D-HIST-INIT`). Current Migration 5 enforces only the shared domain CHECK; type/status pairing requires app validation + additive DB constraint. |
| D-DUP | **Duplicate pin workflow.** Suggest nearby possible duplicates before submitting a new pin. Never automatically reject or merge a new pin. Moderators control duplicate linking and unlinking. Preserve original records, authorship, confirmations, and audit history. Duplicate search radius/distance threshold must be configurable. | **Approved** *(additive schema & API contract pending)* | Configurable duplicate search radius (no numeric radius approved), time window, exact moderator link/unlink endpoint paths, and multi-hop chain handling. Recommended future model: nullable `pins.duplicate_of_pin_id` referencing canonical pin (not yet implemented; distinct from existing `flags.duplicate_candidate_pin_id`). |
| D-EDIT-VERIFY | **Material edit re-verification — Option B (verification rounds).** Each pin has a sequence of verification rounds. Minor corrections (spelling, wording) keep the current round and its confirmations. Material changes to location, category, or substantially changed description reset `community_verification_state` to `UNCONFIRMED` and start a new verification round. Previous rounds and their confirmations remain preserved as historical records and **never** count toward the new round's quorum. Each eligible resident (excluding the pin creator) can confirm **once per round**; residents who confirmed in previous rounds **may confirm again** in the new round. Only current-round confirmations count toward the configurable quorum of `3`. Record material edits and re-verification events in audit history. | **Approved (Option B)** *(additive schema pending review & migration)* | Exact determination rule for when a description change is "substantial" (requires specification during implementation, potentially with moderator review; do not invent an automated text-comparison algorithm or arbitrary threshold). Schema proposal (`pin_verification_rounds` + `pin_confirmations.verification_round_id` + replacing `UNIQUE (pin_id, user_id)` with `UNIQUE (verification_round_id, user_id)`) is proposed design pending review in `ducs/DATABASE_SCHEMA_DESIGN.md`. |

## 3. Open decisions still requiring team/mentor confirmation

| ID | Question | Proposed default / status | Owner |
|---|---|---|---|
| Q-01 | What authoritative Jimma City boundary should geofencing use? | Obtain/validate polygon; do not use rough rectangle as final boundary. | Chara + Meti |
| Q-02 | Which neighborhoods/kebeles are included in pilot? | Define from validated pilot boundary and local research. | All |
| Q-09 | Which map tile provider is suitable? | Evaluate terms, attribution, quotas and reliability before production. | Adil + Chara |
| Q-10 | Is Nominatim suitable for production reverse geocoding? | Review its usage policy; use a compliant provider if necessary. | Chara |
| Q-11 | Which media provider and upload strategy? | Still undecided; must fit approved storage-provider abstraction (`Q-05`), private originals, EXIF stripping, and safe public variants. | Chara |
| Q-12 | Which languages are included at pilot launch? | Prepare Afaan Oromoo, Amharic and English; validate translation quality. | Adil + all |
| Q-13 | What notifications are P0 vs P1? | In-app notification center P1; push/email later. | All |
| Q-15 | What content is prohibited and how are appeals handled? | Eight flag reasons provisionally approved in Migration 7; publish moderation rules and review procedure. Appeals deferred from MVP. | All |
| Q-16 | Who may contribute heritage facts and what sources are accepted? | Community suggestions require review and attribution where possible. | Adil + Muaz |
| Q-17 | Which hosting/domain providers will be used? | Choose after evaluating cost, access, backups and operational capability. | Chara |

*(Cross-referenced schema/implementation items also open: `D-POSTGIS`, `D-ROLES`, `D-HIST-INIT`, `D-LEN` — see `ducs/DATABASE_SCHEMA_DESIGN.md` Section 13.)*

## 4. Product behavior clarifications

### Community confirmation is not official verification

The approved quorum of **3 distinct eligible residents** (`Q-06`) is only a community signal that multiple verified, eligible residents corroborated a report. UI wording must say `Community confirmed`, not `Officially verified`.

### Community resolution feedback is not administrative resolution

`APPEARS_RESOLVED` is a user feedback signal. The public page can show that community members think the issue may be resolved, while the administrative status remains `OPEN` until an authorized reviewer changes it.

### Administrative status source must be visible

A status history entry must identify whether the change came from a platform moderator, administrator or system process. Do not claim municipal confirmation without actual evidence/partnership.

### Duplicate reports should not disappear silently

Show nearby candidate reports before submission using a configurable radius (`D-DUP`). Never auto-reject or auto-merge. Moderators may link/unlink duplicates, retaining original records, authorship, confirmations, and audit history.

### Material edits preserve history while resetting verification

Minor spelling/wording edits keep the current verification round and existing confirmations. Under approved **Option B (`D-EDIT-VERIFY`)**, material edits to location, category, or substantially changed descriptions reset `community_verification_state` to `UNCONFIRMED` and open a new verification round. Previous rounds and confirmations remain preserved for history/audit and never count toward the new round's quorum; residents who confirmed in a previous round may confirm again once per new round.

## 5. Research checklist

- [ ] Interview residents from different Jimma neighborhoods.
- [ ] Interview students and visitors.
- [ ] Speak with relevant community leaders where appropriate.
- [ ] Validate common problem categories and language.
- [ ] Learn how residents currently share reports and updates.
- [ ] Validate expected privacy and moderation safeguards.
- [ ] Verify heritage location names, coordinates and descriptions.
- [ ] Validate boundary geometry and pilot area.
- [ ] Test usability on common mobile devices and constrained connections.

## 6. Change control

When a decision is made:
1. Add the decision to the table with date and owner.
2. Update PRD, architecture or API contract if affected.
3. Create an ADR for significant technical choices.
4. Notify all three developers.
5. Update dependent tasks and acceptance criteria.
