# EchoMap Jimma — System Architecture & Technical Design

| Field        | Value                                                      |
| ------------ | ---------------------------------------------------------- |
| Version      | 1.0                                                        |
| Status       | Proposed; requires mentor/team approval                    |
| Owner        | Chera Tolosa (Lucky)                                       |
| Applications | Backend, Frontend, Dashboard — three separate repositories |

## 1. Architecture principles

1. One centralized Backend owns business logic, data, authentication, authorization and integrations.
2. Frontend and Dashboard are separate application workspaces within the EchoMap Jimma monorepo and independent clients of the same Backend API.
3. The browser applications never connect directly to PostgreSQL or object storage credentials.
4. The Backend owns the OpenAPI specification and publishes versioned API contracts.
5. Enforce authorization in the Backend; hiding a button is not authorization.
6. Build a modular monolith first. Avoid premature microservices.
7. Optimize for mobile networks, data minimization and maintainability.

## 2. High-level architecture

```text
                 ┌──────────────────────────┐
                 │       Public Users       │
                 └────────────┬─────────────┘
                              │ HTTPS
                 ┌────────────▼─────────────┐
                 │          Frontend       │
                 │ Resident / Visitor UI   │
                 └────────────┬─────────────┘
                              │
                              │ HTTPS REST / JSON
                              ▼
┌────────────────────┐   ┌──────────────────────────────┐
│ Admin / Moderators │   │           Backend            │
└─────────┬──────────┘   │ Auth, RBAC, API, Validation,  │
          │ HTTPS        │ Business Logic, Audit, Media  │
┌─────────▼──────────┐   └──────┬───────────┬───────────┘
│     Dashboard      │──────────┘           │
│ Admin Operations   │                      │
└────────────────────┘             ┌────────▼────────┐
                                   │ PostgreSQL +    │
                                   │ PostGIS         │
                                   └─────────────────┘
                                             │
                                   ┌─────────▼────────┐
                                   │ Object Storage   │
                                   │ Images / thumbs  │
                                   └──────────────────┘
```

Both client applications call the same API base URL, e.g. `https://api.example.org/api/v1`. There is exactly one authoritative database and one set of domain services.

## 3. Application and workspace boundaries

### 3.1 Backend repository

Responsible for:

- REST API and OpenAPI contract.
- PostgreSQL/PostGIS schema, migrations and seed tooling.
- Authentication, session/token lifecycle and RBAC.
- User, pin, media, verification, status, moderation, notification and heritage modules.
- Business rules and validation.
- Object storage integration and image processing.
- Audit logs, rate limiting, logging, monitoring and health checks.
- Deployment and database backup/restore procedures.

Suggested layout:

```text
backend/
src/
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

### 3.2 Frontend repository

Responsible for:

- Public landing/explore experience.
- Interactive map and list/feed.
- Category/status filters and search.
- Pin detail and heritage discovery.
- Registration/login/profile.
- Pin creation, location picker and client-side image compression.
- Community confirmation and progress-feedback UI.
- In-app notifications when API support is available.
- Localization, responsive design and accessibility.

Suggested layout:

```text
frontend/
├── src/
│   ├── app/
│   ├── pages/
│   ├── features/
│   │   ├── map/
│   │   ├── pins/
│   │   ├── submission/
│   │   ├── verification/
│   │   ├── heritage/
│   │   ├── auth/
│   │   └── notifications/
│   ├── components/
│   ├── services/
│   ├── hooks/
│   ├── i18n/
│   ├── styles/
│   └── main.tsx
├── public/
├── tests/
├── .env.example
├── README.md
└── package.json
```

### 3.3 Dashboard repository

Responsible for:

- Admin/moderator login and protected navigation.
- Moderation queue and flag review.
- Pin search, inspection and content actions.
- Administrative status changes with reason.
- Heritage and community update review.
- User and role management (admin-only).
- Basic operational metrics and audit history views.

Suggested layout:

```text
dashboard/
├── src/
│   ├── app/
│   ├── pages/
│   ├── features/
│   │   ├── overview/
│   │   ├── moderation/
│   │   ├── pins/
│   │   ├── users/
│   │   ├── heritage/
│   │   ├── audit/
│   │   └── settings/
│   ├── components/
│   ├── services/
│   ├── hooks/
│   └── styles/
├── tests/
├── .env.example
├── README.md
└── package.json
```

The Backend, Frontend and Dashboard are maintained as separate application workspaces within the EchoMap Jimma monorepo. Each workspace maintains its own `package.json`, application source code, and environment configuration. Dependency installation, lockfile management and shared CI workflows are managed at the monorepo root where appropriate.

Each application may have its own build, test and deployment pipeline. The Frontend and Dashboard consume the Backend's versioned REST API and may use generated API client types from its OpenAPI contract. Neither application connects directly to PostgreSQL or implements a separate backend or shared runtime database layer.

## 4. Proposed technology baseline

These are proposed defaults based on the existing project design; confirm versions and hosting before implementation.

| Layer        | Proposed technology                                                    |
| ------------ | ---------------------------------------------------------------------- |
| Frontend     | React + TypeScript + Vite                                              |
| Dashboard    | React + TypeScript + Vite                                              |
| Styling      | Tailwind CSS or an agreed component system                             |
| Maps         | Leaflet + OpenStreetMap-compatible tile provider                       |
| Backend      | Node.js + TypeScript REST API                                          |
| API contract | OpenAPI 3.x                                                            |
| Database     | PostgreSQL + PostGIS                                                   |
| Validation   | Zod or equivalent schema validation                                    |
| Media        | Cloudinary or S3-compatible object storage                             |
| Geocoding    | Nominatim, subject to usage policy and rate limits                     |
| Testing      | Vitest/Jest, API integration tests, Playwright or equivalent E2E       |
| CI           | GitHub Actions                                                         |
| Hosting      | Team-selected hosting with HTTPS, secrets and managed database backups |

Avoid committing to a map tile/geocoding provider until usage terms, quotas, attribution and production suitability are reviewed.

## 5. Functional module ownership

The backend contains eight main functional modules.

| Module        | Main responsibility                                                                         |
| ------------- | ------------------------------------------------------------------------------------------- |
| Auth          | Registration, login, sessions, token management                                             |
| Users         | Profiles, roles, permissions, account management                                            |
| Reports       | Pins, locations, categories, media, confirmations, feedback, heritage and community updates |
| Moderation    | Flags, verification, review, approval, rejection, visibility                                |
| Notifications | Notification generation, delivery and read state                                            |
| Dashboard     | Administrative statistics and analytics                                                     |
| Audit         | Administrative and important system activity records                                        |
| System        | Health checks, configuration and operational endpoints                                      |

## 6. Data model

The following is a conceptual starting point. Chara owns the final schema and migrations.

### User

- `id` UUID primary key
- `email` unique, private
- `password_hash`
- `display_name`
- `role`: `RESIDENT`, `MODERATOR`, `ADMIN`
- `account_status`: `ACTIVE`, `SUSPENDED`, `DEACTIVATED`
- `preferred_language`
- `created_at`, `updated_at`

### Pin

- `id` UUID
- `author_id` FK User
- `type`: `PROBLEM`, `COMMUNITY_UPDATE`, `CULTURAL_PLACE`
- `category`
- `title`
- `description`
- `location` PostGIS geography/geometry point
- `neighborhood` nullable
- `community_verification_state`: `UNCONFIRMED`, `COMMUNITY_CONFIRMED`
- `administrative_status`: `OPEN`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED`
- `visibility`: `PUBLIC`, `HIDDEN`, `REMOVED`
- `created_at`, `updated_at`

### PinPhoto

- `id`, `pin_id`
- `storage_key`, `public_url` or delivery reference
- `thumbnail_key`
- `mime_type`, `width`, `height`, `size_bytes`
- `caption`
- `created_at`

### Confirmation

- `id`, `pin_id`, `user_id`
- `created_at`
- Unique constraint `(pin_id, user_id)`

### ProgressFeedback

- `id`, `pin_id`, `user_id`
- `feedback`: `STILL_ACTIVE`, `APPEARS_RESOLVED`
- `created_at`, `updated_at`
- Unique current feedback constraint `(pin_id, user_id)`; retain change history if required.

### StatusHistory

- `id`, `pin_id`, `actor_id`
- `old_status`, `new_status`
- `reason`
- `source`: `MODERATOR`, `ADMIN`, `SYSTEM`
- `created_at`

### Flag

- `id`, `pin_id`, `reporter_id`
- `reason`, `details`
- `status`: `OPEN`, `UNDER_REVIEW`, `DISMISSED`, `ACTIONED`
- `reviewed_by`, `reviewed_at`, `resolution_note`
- `created_at`

### HeritageContribution

- `id`, `pin_id` or proposed place data
- `submitted_by`
- `content`, `source_attribution`
- `status`: `PENDING`, `APPROVED`, `REJECTED`
- review metadata

### Notification

- `id`, `user_id`, `type`, `payload`
- `read_at`, `created_at`

### AuditLog

- `id`, `actor_id`, `action`, `entity_type`, `entity_id`
- `before_data`, `after_data` (carefully redacted)
- `reason`, `created_at`, request metadata

## 7. Geospatial design

- Use PostGIS for spatial queries and indexes.
- Validate pins against a vetted Jimma City service-area polygon, not only a rectangular bounding box.
- Use `ST_Contains`/`ST_Covers` or an equivalent tested geometry operation.
- Add a GiST index to the location column.
- Query by map viewport/bounding box and paginate/limit results.
- Cluster markers on the client or via server aggregation when needed.
- Keep user device location transient; persist only the location intentionally submitted with a pin.

The exact boundary source and polygon are an implementation blocker for strict production geofencing and must be documented.

## 8. Media pipeline

1. Client checks supported image type and size.
2. Client compresses/resizes to reduce upload cost.
3. Backend verifies actual file signature/MIME, size and image dimensions.
4. Backend decodes/re-encodes image where practical and strips EXIF metadata.
5. Backend stores processed image and thumbnail in private or controlled object storage.
6. Backend returns safe delivery URLs/references.
7. Tests verify that GPS/device EXIF fields are not present in delivered media.

Never trust client-side compression or metadata stripping as the only security control.

## 9. Authentication and RBAC

- Public read endpoints expose only explicitly public data.
- All create/update/vote/flag operations require an authenticated account.
- Dashboard access requires an appropriate role.
- Every privileged endpoint checks role and resource-level permission server-side.
- Role changes are admin-only and audited.
- Moderator cannot grant admin role.
- Protect sessions/tokens, use secure password hashing, validate origins/CORS and rate-limit auth endpoints.
- Avoid storing long-lived secrets in browser storage where safer cookie-based session design is feasible. Choose token/session strategy in an ADR.

### Initial permission matrix

| Action                      | Public | Resident | Moderator | Admin |
| --------------------------- | -----: | -------: | --------: | ----: |
| Browse public pins          |    Yes |      Yes |       Yes |   Yes |
| Create pin                  |     No |      Yes |       Yes |   Yes |
| Confirm / progress feedback |     No |      Yes |       Yes |   Yes |
| Flag content                |     No |      Yes |       Yes |   Yes |
| Review flags                |     No |       No |       Yes |   Yes |
| Hide/remove content         |     No |       No |       Yes |   Yes |
| Set administrative status   |     No |       No |       Yes |   Yes |
| Manage user roles           |     No |       No |        No |   Yes |
| View audit history          |     No |       No |   Limited |   Yes |

## 10. API conventions

- Base path: `/api/v1`
- Transport: HTTPS
- Content: JSON; multipart or controlled upload flow for media
- Pagination: cursor or limit/offset with documented maximums
- Filtering: query parameters
- Consistent response and error envelopes
- UTC timestamps in ISO 8601
- UUID identifiers
- OpenAPI specification maintained in Backend repository

Frontend and Dashboard must not independently invent endpoint shapes. The API contract document is the integration source of truth.

## 11. Security and privacy controls

- Password hashing with a modern password-hashing algorithm.
- Input validation and output encoding.
- RBAC and ownership checks in the Backend.
- Rate limits for registration, login, pin creation, uploads, flags and votes.
- File signature validation, malware/content checks where available, EXIF stripping.
- CORS allowlist for the two production client origins.
- HTTPS, secret manager/environment configuration and credential rotation.
- Database least-privilege credentials and backups.
- Audit sensitive administrative actions.
- Avoid logging passwords, tokens, private profile data or raw sensitive payloads.
- Document retention, account deletion and incident response.

## 12. Environment configuration

### Backend `.env.example`

```env
NODE_ENV=development
PORT=5000
DATABASE_URL=postgresql://user:password@localhost:5432/echomap_jimma
APP_ORIGIN=http://localhost:5173
FRONTEND_ORIGIN=http://localhost:5173
DASHBOARD_ORIGIN=http://localhost:5174
AUTH_SECRET=replace-with-strong-random-secret
AUTH_ACCESS_TTL=15m
AUTH_REFRESH_TTL=7d
STORAGE_PROVIDER=cloudinary
STORAGE_CLOUD_NAME=
STORAGE_API_KEY=
STORAGE_API_SECRET=
JIMMA_BOUNDARY_SOURCE=
VERIFICATION_QUORUM=3
DUPLICATE_RADIUS_METERS=25
LOG_LEVEL=debug
```

### Frontend `.env.example`

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
VITE_MAP_TILE_URL=
VITE_MAP_ATTRIBUTION=
```

### Dashboard `.env.example`

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

Use placeholders only. Never commit `.env` files, real keys or credentials. Validate required variables at startup.

## 13. Observability and operations

- Health endpoint for service and dependency status.
- Structured application logs with request/correlation IDs.
- Error monitoring and alerting appropriate to hosting.
- Database backups and tested restore procedure.
- Upload/storage monitoring and quota alerts.
- Metrics for API latency, error rates, upload failures and moderation queue.
- Document deployment, rollback and incident procedures.

## 14. Deployment model

- Deploy Backend as one API service.
- Deploy Frontend as a separate static/web application.
- Deploy Dashboard as a separate static/web application.
- Configure both clients to use the same Backend API URL.
- Configure CORS for both origins.
- Use separate development/staging/production environment variables.
- Run migrations as a controlled release step.
- Do not let either frontend run migrations or access the database directly.

## 15. Architecture decisions to record

Create ADRs for:

1. Authentication/session strategy.
2. Exact Jimma boundary data source and geospatial representation.
3. Media provider and upload strategy.
4. Map tile and geocoding provider.
5. Hosting, domain and environment topology.
6. Notification delivery and consent.
7. Data retention and account deletion.
