# EchoMap Jimma — API Contract (Initial Draft)

**Owner:** Backend — Chara Tolosa (Lucky)  
**Consumers:** Frontend — Adil Abde; Dashboard — Muaz Tahir  
**Base path:** `/api/v1`  
**Status:** Draft; finalize in Backend OpenAPI before integration.

## 1. Contract rules

- Backend is the single source of truth for API behavior.
- The OpenAPI file in the Backend repository is authoritative.
- Both Frontend and Dashboard use the same base API.
- All privileged behavior is enforced by Backend authorization.
- Do not rely on UI-only permission checks.
- Use UTC ISO 8601 timestamps and UUID IDs.
- Do not expose private user fields in public DTOs.

## 2. Standard response shapes

### Success

```json
{
  "data": {},
  "meta": {}
}
```

`meta` may be omitted when not relevant.

### Error

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request could not be processed.",
    "details": []
  }
}
```

Never return stack traces, secrets or internal database details to clients.

## 3. Authentication, Sessions & Account Lifecycle

**Approved model (`Q-03`):** **Server-side cookie sessions** (do **not** use Bearer JWT/refresh-token as the primary authentication model).

- Opaque, cryptographically random session tokens; only token hashes are stored in PostgreSQL (`auth_sessions` — **required future additive migration; not yet implemented**).
- Delivered via **`HttpOnly` cookies** with environment-appropriate `Secure` and `SameSite` attributes.
- Supports expiration, session rotation, and revocation (including on logout and account deletion/anonymization).
- **CSRF protection is required** for state-changing cookie-authenticated requests (exact mechanism/header name configurable).
- **Password hashing:** **Argon2id** (approved algorithm; cost parameters configurable).
- Session lifetime, cookie name/attributes, rotation/reuse-detection policy, and token-hash parameters remain configurable implementation details.

**Email verification (`Q-04` — approved, required):**

- Users may register and log in before verifying their email (`users.email_verified_at` exists in Migration 2; token storage table and email delivery provider/config are **future implementation work**).
- Unverified users **cannot** perform normal authenticated platform actions (e.g., creating/editing pins, uploading photos, confirming reports, submitting progress feedback, flagging, or submitting heritage contributions).
- Accessible before email verification: registration, login, email verification, resend verification, and logout (and safe own-profile read via `/auth/me` if allowed by policy).
- Verification tokens must be **single-use and expire**; verification attempts and resend requests must be **rate-limited**.

**Account deletion (`Q-14` — approved):**

- Accounts are **anonymized, not hard-deleted**, preserving necessary historical relationships (pins, confirmations, administrative status history, and audit logs).
- All active sessions are revoked and anonymized accounts cannot sign in again.
- Exact anonymized field values, retention periods, and photo/session metadata purge policy remain open implementation/policy details.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Create resident account (Argon2id password hash) |
| POST | `/auth/login` | Public | Authenticate and establish server-side `HttpOnly` session cookie |
| POST | `/auth/logout` | Authenticated (pre-verification allowed) | Revoke current session and clear cookie (CSRF-protected) |
| GET | `/auth/me` | Authenticated | Return current user's safe profile (including verification status) |
| POST | `/auth/verify-email` *(proposed)* | Public / Authenticated (pre-verification allowed) | Verify email with single-use, expiring token (rate-limited) |
| POST | `/auth/verify-email/resend` *(proposed)* | Authenticated (unverified allowed) | Request a new verification email (rate-limited) |
| DELETE | `/users/me` *(proposed)* | Verified authenticated user | Anonymize account, revoke all active sessions, block future sign-in (CSRF-protected) |

Registration fields (proposed): `email`, `password`, `displayName`, `preferredLanguage`.

*(Note: `POST /auth/refresh` from the earlier draft belonged to the superseded Bearer/refresh-token assumption. Session rotation/expiry handling follows the server-side cookie-session model under `Q-03`.)*

## 4. Pins and discovery

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/pins` | Public | List public pins by viewport/filter |
| POST | `/pins` | Verified Resident+ | Create pin (CSRF-protected) |
| GET | `/pins/:pinId` | Public if visible | Pin detail and public history |
| PATCH | `/pins/:pinId` | Verified Owner or Moderator+ | Edit permitted fields (CSRF-protected) |
| POST | `/pins/:pinId/flags` | Verified Resident+ | Flag content (CSRF-protected) |
| GET | `/pins/nearby` | Authenticated or public | Suggest nearby possible duplicate pins before submission (configurable radius; never auto-rejects or auto-merges) |

### Owner-editable vs protected fields on `PATCH /pins/:pinId` (`Q-07` & `D-EDIT-VERIFY`)

- **Owners may edit:** `title`, `description`, `category`, location (`latitude`/`longitude`), and their own photos (add/remove via the media endpoints below).
- **Owners may NOT edit:** pin `type` (immutable after publication), `administrativeStatus`, `visibility` / moderation decisions, other residents' confirmations, or other residents' progress feedback.
- Changed locations must be validated against the approved Jimma service boundary once available (`Q-01`).
- Category and location edits must be identifiable for moderator review and preserved in audit history.
- **Material edit re-verification (`D-EDIT-VERIFY` Option B):** Minor spelling/wording corrections keep the current verification round and existing confirmations. Material changes to location, category, or substantially changed description reset `communityVerificationState` to `UNCONFIRMED` and start a new verification round **without deleting previous rounds or confirmation records**. Previous confirmations never count toward the new round's quorum; residents who confirmed in a previous round **may confirm again** once in the new round. Exact rule for "substantial" description changes remains an open implementation detail.
- Editing a pin is separate from updating/deleting a user's own progress feedback through the `/progress-feedback` endpoints below.

### Administrative statuses by pin type (`D-STAT`)

| Pin type | Allowed `administrativeStatus` values |
|---|---|
| `PROBLEM` | `OPEN`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED` |
| `COMMUNITY_UPDATE` | `OPEN`, `ARCHIVED` |
| `CULTURAL_PLACE` | `OPEN`, `ARCHIVED` |

`visibility` (`PUBLIC`, `HIDDEN`, `REMOVED`) remains independent of `administrativeStatus`. *(Database constraint enforcing type/status combinations is a future additive migration; Migration 5 currently enforces only the shared domain CHECK.)*

Suggested `GET /pins` query parameters:
- `west`, `south`, `east`, `north` (viewport bounds)
- `type`
- `category`
- `administrativeStatus`
- `communityVerificationState`
- `q`
- `neighborhood`
- `cursor`
- `limit`

Backend must clamp query limits and validate geographic bounds.

### Create pin request (illustrative)

```json
{
  "type": "PROBLEM",
  "category": "ROAD_INFRASTRUCTURE",
  "title": "Damaged road surface",
  "description": "A damaged section of road needs attention.",
  "latitude": 7.67,
  "longitude": 36.83,
  "neighborhood": "Optional neighborhood name"
}
```

Coordinates are examples only, not an authoritative boundary. Production validation uses the approved Jimma polygon.

## 5. Media

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/pins/:pinId/photos` | Verified Owner or authorized role | Upload processed photo (optional on pin creation; CSRF-protected) |
| DELETE | `/pins/:pinId/photos/:photoId` | Verified Owner or Moderator+ | Remove eligible photo (CSRF-protected) |

**Approved media rules (`Q-05`):**
- Photos are **optional** when creating a pin.
- Users may upload existing photos **or capture directly using a supported device camera**; camera capture is strictly a **client-side capability** feeding the same `POST /pins/:pinId/photos` endpoint (no separate backend camera API).
- Backend validates actual file content/MIME type and file size, strips EXIF metadata (especially GPS coordinates), generates safe public image variants, and **never exposes private originals publicly**.
- Uses a storage-provider abstraction; actual storage provider selection remains open (`Q-11`).

## 6. Community confirmation and progress feedback

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/pins/:pinId/confirmations` | Verified Resident+ | Confirm report (CSRF-protected) |
| DELETE | `/pins/:pinId/confirmations/me` | Verified Resident+ | Remove own confirmation if policy allows (CSRF-protected) |
| PUT | `/pins/:pinId/progress-feedback` | Verified Resident+ | Set `STILL_ACTIVE` or `APPEARS_RESOLVED` (CSRF-protected) |
| DELETE | `/pins/:pinId/progress-feedback/me` | Verified Resident+ | Remove own feedback if policy allows (CSRF-protected) |

Example feedback request:

```json
{
  "feedback": "STILL_ACTIVE"
}
```

**Approved confirmation quorum & verification-round rules (`Q-06`, `D-06`, `D-EDIT-VERIFY` Option B):**
- Each pin has a sequence of verification rounds *(proposed future additive schema; not yet implemented)*.
- `POST /pins/:pinId/confirmations` applies to the pin's **current** verification round.
- Quorum is **3 distinct eligible residents** (configurable, never hardcoded in SQL).
- Pin creator **cannot** confirm their own pin.
- A user may confirm a given pin **only once within a particular round**; a user who confirmed in a previous round **may confirm again** in a later round after a material-edit reset.
- Only **verified** and otherwise eligible resident accounts count, and **only current-round confirmations** count toward quorum.
- Historical rounds and confirmations remain preserved and never count toward a new round's quorum.
- Community verification state updates transactionally when the threshold is reached.
- Reaching quorum (and community progress feedback) must **never** automatically change `administrativeStatus` to `RESOLVED`.
- **Confirmation removal (`DELETE /pins/:pinId/confirmations/me` — approved rule):** When a resident removes their confirmation from the **current** verification round, the backend recalculates eligible confirmations in that round transactionally. If the count falls below the configurable quorum (default `3`), `communityVerificationState` is set to `UNCONFIRMED`; if quorum remains satisfied, `COMMUNITY_CONFIRMED` is retained. Historical confirmations from closed rounds never affect current verification state, removal never changes `administrativeStatus`, and historical verification-round and audit records are preserved. *(Whether confirmations from closed rounds may be deleted remains an open policy question.)*
- *Proposed API change (not yet implemented):* `GET /pins/:pinId` and confirmation responses will need to reflect current-round context/counts cleanly (exact DTO field names remain to be finalized in OpenAPI before integration).

## 7. Administrative operations

**Approved role boundaries (`Q-08`):**
- **Moderator (`MODERATOR`):** review flags, hide and restore content, change administrative pin status, review heritage contributions, and (per `D-DUP`) link/unlink duplicate pins.
- **Administrator (`ADMIN`) only:** user management, role management, system configuration, and category management.
- *Open ambiguity:* exact **audit-log visibility scope** for moderators on `GET /admin/audit-logs` and whether moderators have read-only access to categories.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/admin/overview` | Moderator+ | Dashboard summary |
| GET | `/admin/flags` | Moderator+ | List moderation queue |
| PATCH | `/admin/flags/:flagId` | Moderator+ | Review/resolve flag (CSRF-protected) |
| PATCH | `/admin/pins/:pinId/visibility` | Moderator+ | Hide/restore/remove eligible content (CSRF-protected) |
| PATCH | `/admin/pins/:pinId/status` | Moderator+ | Set allowed type-specific administrative status (`D-STAT`, CSRF-protected) |
| PATCH | `/admin/pins/:pinId/duplicate` *(proposed future — `D-DUP`)* | Moderator+ | Link/unlink duplicate pin to canonical pin while preserving originals, authorship, confirmations & audit history (CSRF-protected; exact path not yet finalized) |
| GET | `/admin/audit-logs` | Admin; limited Moderator *(scope TBD)* | Search audit history |
| GET | `/admin/users` | Admin | Search users |
| PATCH | `/admin/users/:userId/role` | Admin | Change user role (CSRF-protected) |
| GET | `/admin/heritage/contributions` | Moderator+ | Review heritage submissions |
| PATCH | `/admin/heritage/contributions/:id` | Moderator+ | Approve/reject contribution (CSRF-protected) |

Administrative status request:

```json
{
  "status": "IN_PROGRESS",
  "reason": "Reviewed by platform moderation team; progress reported by a trusted source."
}
```

A status change must create an immutable audit/status-history event with actor, timestamp, old/new status and reason.

## 8. Heritage and community updates

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/heritage/places` | Public | Browse curated places |
| POST | `/heritage/contributions` | Resident+ | Suggest place/correction |
| GET | `/updates` | Public | Browse community updates |
| POST | `/updates` | Resident+ | Create community update |

Moderation workflow for heritage contributions and updates must be enforced by Backend.

## 9. Notifications

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/notifications` | Authenticated | List current user's notifications |
| PATCH | `/notifications/:id/read` | Owner | Mark notification read |
| POST | `/notifications/read-all` | Authenticated | Mark all current user's notifications read |

Notifications are P1 unless the team explicitly promotes them to P0.

## 10. Error codes

| HTTP | Code | Meaning |
|---:|---|---|
| 400 | `VALIDATION_ERROR` | Invalid request |
| 401 | `UNAUTHENTICATED` | Missing/invalid authentication |
| 403 | `FORBIDDEN` | Authenticated but not authorized |
| 404 | `NOT_FOUND` | Resource unavailable |
| 409 | `CONFLICT` | Duplicate/current-state conflict |
| 413 | `FILE_TOO_LARGE` | Upload exceeds limit |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Unsupported file type |
| 422 | `LOCATION_OUT_OF_AREA` | Location outside approved Jimma area |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server failure |

## 11. Integration checklist

Before a Frontend or Dashboard feature is considered integrated:
- [ ] Endpoint exists in OpenAPI.
- [ ] Request and response DTOs are documented.
- [ ] Auth requirements and roles are explicit.
- [ ] Error codes are documented.
- [ ] Pagination and filtering behavior are documented.
- [ ] Backend tests cover the endpoint and authorization.
- [ ] Client uses generated or contract-aligned types.
- [ ] Loading, empty, error and retry states are implemented.
