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

## 3. Authentication

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Create resident account |
| POST | `/auth/login` | Public | Authenticate |
| POST | `/auth/refresh` | Refresh credential | Refresh session/token |
| POST | `/auth/logout` | Authenticated | Revoke session |
| GET | `/auth/me` | Authenticated | Return current user's safe profile |

Registration fields (proposed): `email`, `password`, `displayName`, `preferredLanguage`.

## 4. Pins and discovery

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/pins` | Public | List public pins by viewport/filter |
| POST | `/pins` | Resident+ | Create pin |
| GET | `/pins/:pinId` | Public if visible | Pin detail and public history |
| PATCH | `/pins/:pinId` | Owner or moderator/admin | Edit permitted fields |
| POST | `/pins/:pinId/flags` | Resident+ | Flag content |
| GET | `/pins/nearby` | Authenticated or public | Find possible duplicates / nearby pins |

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
| POST | `/pins/:pinId/photos` | Owner or authorized role | Upload processed photo |
| DELETE | `/pins/:pinId/photos/:photoId` | Owner or moderator/admin | Remove eligible photo |

Upload implementation may use multipart upload through Backend or a controlled pre-signed upload flow. The chosen flow must ensure server-side validation and EXIF stripping before public delivery.

## 6. Community confirmation and progress feedback

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/pins/:pinId/confirmations` | Resident+ | Confirm report |
| DELETE | `/pins/:pinId/confirmations/me` | Resident+ | Remove own confirmation if policy allows |
| PUT | `/pins/:pinId/progress-feedback` | Resident+ | Set `STILL_ACTIVE` or `APPEARS_RESOLVED` |
| DELETE | `/pins/:pinId/progress-feedback/me` | Resident+ | Remove own feedback if policy allows |

Example feedback request:

```json
{
  "feedback": "STILL_ACTIVE"
}
```

Community feedback must never directly change administrative status.

## 7. Administrative operations

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/admin/overview` | Moderator+ | Dashboard summary |
| GET | `/admin/flags` | Moderator+ | List moderation queue |
| PATCH | `/admin/flags/:flagId` | Moderator+ | Review/resolve flag |
| PATCH | `/admin/pins/:pinId/visibility` | Moderator+ | Hide/restore/remove eligible content |
| PATCH | `/admin/pins/:pinId/status` | Moderator+ | Set administrative progress status |
| GET | `/admin/audit-logs` | Admin; limited Moderator | Search audit history |
| GET | `/admin/users` | Admin | Search users |
| PATCH | `/admin/users/:userId/role` | Admin | Change user role |
| GET | `/admin/heritage/contributions` | Moderator+ | Review heritage submissions |
| PATCH | `/admin/heritage/contributions/:id` | Moderator+ | Approve/reject contribution |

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
