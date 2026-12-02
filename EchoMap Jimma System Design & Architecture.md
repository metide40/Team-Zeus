# System Design & Architecture

> **Purpose:** This document defines the proposed system architecture and the technical design that guides implementation for **EchoMap Jimma**. Items still pending team confirmation are marked as **TBD** rather than making assumptions.

---

## 1. Document Information

| Field | Details |
|---|---|
| Project name | EchoMap Jimma |
| Document owner | Chara Tolosa (Team Leader, Architecture & Backend/Infra Lead) |
| Contributors | Chara Tolosa (Backend & Architecture), Adil Abde (Frontend Lead), Muaz Tahir (Frontend Lead) |
| Project mentor | Meti |
| Version | 1.0 |
| Status | Draft |
| Last updated | December 1, 2026 |

### 1.1 Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0 | December 1, 2026 | Chara Tolosa | Initial system design and architecture draft for EchoMap Jimma with Adil Abde and Muaz Tahir assigned as Frontend Leads |

---

## 2. System Overview

### 2.1 Purpose

**EchoMap Jimma** is a community-powered, location-aware web platform built for residents, students, and visitors of Jimma City. Currently, reports about local infrastructure issues (such as damaged roads, water interruptions, uncollected waste, or broken streetlights) and timely neighborhood updates are scattered across unstructured social media posts without precise coordinates, verification mechanisms, or resolution tracking. At the same time, Jimma's historical and cultural landmarks lack an accessible, interactive community map. EchoMap Jimma solves both problems by providing a unified map-first platform where users can pin locations, upload photo evidence, verify peer reports, track problem resolution, and discover local cultural heritage.

### 2.2 Goals

- Enable Jimma City residents to submit geo-tagged problem reports and community updates with photo proof in under 45 seconds.
- Increase report reliability through community verification voting and transparent, auditable resolution status tracking (`Open` -> `Verified` -> `In Progress` -> `Resolved`).
- Showcase and preserve Jimma's historical and cultural places (such as Aba Jifar Palace, Jimma Museum, and traditional markets) on an interactive map.
- Deliver a fast, mobile-first experience optimized for intermittent cellular data connections across Jimma.

### 2.3 Scope

**In scope**
- Interactive map of Jimma City with marker clustering, category filtering (`Local Problems`, `Community Updates`, `Historical & Cultural Places`), and keyword/kebele search.
- Pin submission workflow with GPS auto-detection, draggable map pin placement within Jimma City bounds, and compressed photo uploads.
- Community verification system (confirming active reports and voting on problem resolution) and chronological status timeline.
- User registration/authentication, user report history, and basic spam/duplicate flagging.

**Out of scope**
- Native iOS and Android app store binaries (v1.0 targets mobile-first responsive web / PWA).
- Automated API integration with municipal utility or city administration internal dispatch software.
- Offline map tile caching or real-time turn-by-turn voice navigation.

### 2.4 Users and External Actors

| Actor | Description | Main interactions |
|---|---|---|
| Resident / Student | Authenticated community members living or studying in Jimma City | Create pins, upload photos, verify peer reports, vote on resolutions, flag spam |
| Visitor / Public Browser | Unauthenticated users exploring Jimma City | Browse the map, filter categories, view problem statuses, explore historical & cultural places |
| Community Moderator / Admin | Trusted team members (Chara, Adil, Muaz) or local leads overseeing content quality | Review flagged pins, update official resolution statuses, curate cultural landmarks |
| Project Mentor | Meti | Review architectural decisions, milestone progress, and release readiness |
| Map & Geocoding Provider | OpenStreetMap / Nominatim tile and reverse-geocoding services | Serve map tiles bounded to Jimma and resolve coordinates to local kebele/street names |
| Cloud Media Storage | Object storage / CDN (e.g., Cloudinary or S3-compatible bucket) | Store optimized, EXIF-stripped pin photos and serve responsive thumbnails |

---

## 3. Requirements

### 3.1 Functional Requirements

| ID | Requirement | Priority | Related feature |
|---|---|---|---|
| FR-01 | The system shall display an interactive map centered on Jimma City with clustered markers color-coded by pin type and status. | High | Interactive Map Explorer |
| FR-02 | The system shall allow authenticated users to create pins under `Local Problems`, `Community Updates`, or `Historical & Cultural Places` with a title, description, category, and coordinates inside Jimma City bounds. | High | Pin Submission |
| FR-03 | The system shall require at least one photo attachment for `Local Problems` and support up to three compressed photos per pin. | High | Photo Evidence Upload |
| FR-04 | The system shall allow authenticated users (excluding the pin's author) to verify a pin's accuracy or submit a resolution vote. | High | Community Verification |
| FR-05 | The system shall automatically transition a pin from `OPEN` to `VERIFIED` once a configurable verification quorum (default: 3 confirmations) is reached, and record every status change in an audit timeline. | High | Resolution Tracking |
| FR-06 | The system shall allow users to filter pins by type, category, resolution status, and kebele/neighborhood, or switch between Map View and List Feed View. | Medium | Discovery & Filtering |
| FR-07 | The system shall allow users to flag duplicate, spam, or inappropriate pins for moderator review. | Medium | Content Moderation |

### 3.2 Non-Functional Requirements

| Category | Requirement / target | How it will be evaluated |
|---|---|---|
| Performance | Initial map view loads in < 3.0s on 4G mobile; API read queries respond in < 300ms (p95); uploaded photos compressed to <= 400KB. | Lighthouse mobile audit & API load testing |
| Availability | 99.5% uptime during pilot operations. | Automated uptime health-check monitoring |
| Scalability | Support up to 5,000 active Jimma users, 10,000 pins, and 200 concurrent users without map lag. | Marker clustering tests & k6 load simulation |
| Security | Strip all EXIF GPS/device metadata from uploaded photos; enforce server-side RBAC, JWT validation, and rate limiting. | Security checklist review & automated API tests |
| Reliability | Atomic database transactions for verification counts and status updates; graceful retry/fallback on failed photo uploads. | Integration failure testing |
| Maintainability | Modular client-server codebase with shared TypeScript types, ESLint/Prettier enforcement, and >= 75% unit test coverage on core domain logic. | CI pipeline checks & code review |
| Accessibility | WCAG 2.1 AA color contrast on status badges, keyboard-accessible controls, and alt text on pin images. | Automated accessibility audit & manual check |
| Compatibility | Full responsiveness across Chrome/Safari/Firefox on Android (360px+ viewports), iOS, and desktop browsers. | Cross-device browser testing |

---

## 4. Architecture Overview

### 4.1 Architecture Style

**Selected style:** Client-Server Modular Monolith

**Reason for selection:**  
A client-server modular monolith provides clean separation between the mobile-first map frontend (led by Adil Abde and Muaz Tahir) and the RESTful backend (led by Chara Tolosa) while keeping deployment, local development, and data consistency simple for our 3-member engineering team. Domain modules (Auth, Pins, Media, Verification, Moderation) live inside a single deployable backend service backed by one relational database, avoiding the operational overhead of microservices while preserving clear module boundaries.

**Alternatives considered:**

| Option | Advantages | Disadvantages | Decision |
|---|---|---|---|
| Client-Server Modular Monolith | Simple deployment, strong ACID transactions for verifications, shared TypeScript contracts, low hosting cost | Single runtime scaling unit | **Selected** |
| Microservices | Independent service scaling and deployment | High DevOps complexity, distributed transaction overhead for simple verification counters | Rejected |
| Backend-as-a-Service (BaaS only) | Very fast initial setup | Harder to enforce custom geospatial bounding-box rules, EXIF stripping, and verification state machines | Rejected |

### 4.2 High-Level Architecture Diagram

```mermaid
flowchart TD
    U[Jimma Residents, Visitors & Moderators] --> C[Mobile-First Web Client\nReact + Leaflet\nAdil Abde & Muaz Tahir]
    C -->|HTTPS JSON / Multipart| API[REST API Gateway & Controllers\nNode.js + Express/Fastify\nChara Tolosa]
    API --> AUTH[Auth & RBAC Middleware]
    API --> PIN_SVC[Pin & Geospatial Service]
    API --> VER_SVC[Verification & Resolution Engine]
    API --> MOD_SVC[Moderation & Flagging Service]
    PIN_SVC --> DB[(PostgreSQL + PostGIS)]
    VER_SVC --> DB
    MOD_SVC --> DB
    PIN_SVC -->|Optimized Images| OBJ[(Cloud Object Storage / CDN)]
    PIN_SVC -.->|Reverse Geocode| GEO[Nominatim / OSM API]
    C -.->|Map Tiles| TILES[OpenStreetMap Tile Server]
```

### 4.3 Architecture Description

- **Presentation Layer (`apps/client` — Adil Abde & Muaz Tahir):** A responsive Single-Page Application (SPA) centered on an interactive map of Jimma City. It handles client-side image resizing before upload, geolocation capture, marker clustering, discovery/feed views, verification interactions, and local UI state.
- **API & Domain Layer (`apps/server` — Chara Tolosa):** Exposes versioned REST endpoints (`/api/v1`). Incoming requests pass through rate-limiting, JWT authentication, and schema validation middleware before reaching modular domain services (`PinService`, `VerificationService`, `MediaService`, `ModerationService`).
- **Data Persistence Layer:** PostgreSQL (with PostGIS spatial indexing or bounding-box indexes) stores relational records (`users`, `pins`, `pin_photos`, `verifications`, `status_updates`, `flags`) with ACID guarantees.
- **Media & External Services:** Images are stripped of EXIF metadata and compressed before uploading to Cloud Object Storage, returning CDN URLs stored in PostgreSQL. Map tiles are fetched directly by the client from OpenStreetMap, while optional reverse geocoding resolves coordinates to Jimma kebeles (e.g., Kochi, Hermata, Ginjo, Jiren).

---

## 5. Technology Stack

| Layer / Concern | Selected technology | Purpose | Status |
|---|---|---|---|
| Client / Frontend | React + TypeScript + Tailwind CSS | Mobile-first responsive UI, forms, and list/detail views | Proposed |
| Mapping Engine | Leaflet + React-Leaflet + MarkerCluster | Lightweight interactive map rendering on low-end mobile browsers | Proposed |
| Backend | Node.js + TypeScript + Express (or Fastify) | Modular REST API and core verification/geospatial business logic | Proposed |
| API style | REST (JSON + Multipart Form Data) | Standard, cacheable HTTP endpoints for web clients | Proposed |
| Database | PostgreSQL (with PostGIS) | Geospatial bounding-box queries and ACID verification transactions | Proposed |
| Cache | None (in-memory rate-limit store in v1.0; Redis **TBD** if needed) | Keep v1.0 infrastructure lean | Proposed |
| Authentication | JWT (Access + Refresh tokens) + bcrypt | Stateless API authentication and secure password hashing | Proposed |
| Image Processing & Storage | Browser Canvas/Compression + Sharp (server) + Cloudinary/S3 | Client/server compression, EXIF removal, and CDN delivery | Proposed |
| Hosting / Infrastructure | Vercel/Netlify (Client) + Render/Railway/VPS (API + DB) | Low-cost managed HTTPS hosting | Proposed |
| CI/CD | GitHub Actions | Automated linting, type-checking, testing, and build verification | Proposed |
| Monitoring / Logging | Pino structured logger + UptimeRobot | Request/error logging and endpoint health alerts | Proposed |

---

## 6. Component Design

### 6.1 Component Inventory

| Component | Responsibility | Inputs | Outputs | Owner |
|---|---|---|---|---|
| `MapExplorerUI` | Render Jimma map, clusters, category/status filters, and Cultural/List views | Viewport bounds, filter params, pin list | Interactive map markers, filtered feed views | Adil Abde (Frontend) |
| `PinSubmissionAndDetailUI` | Capture coordinates, compress photos on client, render Pin Detail drawer, verification & auth screens | User form data, GPS/map click, raw image files | Validated multipart pin payload, verification votes | Muaz Tahir (Frontend) |
| `PinService` | Validate Jimma geo-bounds, detect nearby duplicates, persist pins | Pin DTO, user ID, photo URLs | Created/filtered `Pin` records | Chara Tolosa (Backend) |
| `VerificationEngine` | Process confirmations/resolution votes and execute status transitions | `pinId`, `userId`, `voteType`, note | Updated `Pin` status + `StatusUpdate` audit record | Chara Tolosa (Backend) |
| `MediaPipeline` | Validate MIME types, strip EXIF metadata, resize, and upload photos | Raw image buffers | Thumbnail and full-size CDN URLs | Chara Tolosa (Backend) |
| `ModerationService` | Handle spam/duplicate reports and admin status overrides | `pinId`, `reporterId`, reason | Flag records, hidden/archived pin states | Chara Tolosa (Backend) |

### 6.2 Component Details

**Component:** `MapExplorerUI`

- **Responsibility:** Render the interactive Jimma City map with marker clustering, category toggles (`Problems`, `Updates`, `Cultural Places`), kebele/keyword search, and responsive List Feed views.
- **Interfaces:** Consumes `GET /api/v1/pins` and OpenStreetMap tile endpoints; emits selected pin IDs to `PinSubmissionAndDetailUI`.
- **Dependencies:** Leaflet, React-Leaflet, MarkerCluster, shared Jimma bounding-box constants.
- **Data owned:** Client-side map viewport state, active filter state, and cached pin list state.
- **Failure behavior:** Displays offline/retry banner and seamlessly allows switching to the lightweight List Feed View if map tiles fail to load on slow mobile data.
- **Security considerations:** Sanitizes rendered user text via React JSX escaping and restricts map panning/pin placement to Jimma City bounds.
- **Implementation owner:** Adil Abde (Frontend Lead)

**Component:** `PinSubmissionAndDetailUI`

- **Responsibility:** Provide the mobile-first pin creation wizard (GPS auto-locate, draggable map crosshair, client-side photo compression), Pin Detail drawer with resolution timeline, community verification actions, and user Auth/Profile views.
- **Interfaces:** Calls `POST /api/v1/pins`, `POST /api/v1/pins/:id/verify`, `PATCH /api/v1/pins/:id/status`, `POST /api/v1/pins/:id/flag`, and `/api/v1/auth/*`.
- **Dependencies:** Browser Geolocation API, client image compression utility, Nominatim reverse geocoding helper.
- **Data owned:** Form draft state, image preview blobs, and client auth session state.
- **Failure behavior:** Preserves form input locally if a network timeout occurs during photo upload so users can retry without re-typing.
- **Security considerations:** Enforces client-side file size/type checks before upload and attaches JWT authorization headers securely.
- **Implementation owner:** Muaz Tahir (Frontend Lead)

**Component:** `VerificationEngine`

- **Responsibility:** Enforce community verification rules and manage deterministic pin lifecycle state transitions (`OPEN` -> `VERIFIED` -> `IN_PROGRESS` -> `RESOLVED`).
- **Interfaces:** `POST /api/v1/pins/:id/verify`, `PATCH /api/v1/pins/:id/status`
- **Dependencies:** `PinService`, PostgreSQL transaction manager
- **Data owned:** `verifications` and `status_updates` tables
- **Failure behavior:** Rolls back the entire database transaction if vote insertion or count increment fails, preventing inconsistent verification totals.
- **Security considerations:** Rejects self-verification (`pin.authorId === currentUser.id`) and enforces a unique composite constraint `(pinId, userId, voteType)` at the database level.
- **Implementation owner:** Chara Tolosa (Backend & Architecture Lead)

### 6.3 Component Interaction

```mermaid
sequenceDiagram
    actor Resident
    participant Client as Web Client (Adil & Muaz)
    participant API as REST API (Chara)
    participant Media as MediaPipeline
    participant Store as Object Storage
    participant PinSvc as PinService
    participant DB as PostgreSQL

    Resident->>Client: Drops pin in Jimma, attaches photo & submits
    Client->>Client: Compresses image & checks Jimma bounding box
    Client->>API: POST /api/v1/pins (JWT + multipart/form-data)
    API->>API: Validate JWT, rate limit & payload schema
    API->>Media: Process & strip EXIF from photo
    Media->>Store: Upload optimized photo & thumbnail
    Store-->>Media: Return CDN URLs
    Media-->>API: Return photo metadata
    API->>PinSvc: Create pin & check nearby duplicates
    PinSvc->>DB: BEGIN TX: Insert Pin, PinPhoto & initial StatusUpdate
    DB-->>PinSvc: COMMIT & return created Pin
    PinSvc-->>API: Return Pin DTO
    API-->>Client: HTTP 201 Created (Pin JSON)
    Client-->>Resident: Render new pin on Jimma map
```

---

## 7. Data Architecture

### 7.1 Data Storage Strategy

| Data category | Storage location | Reason | Sensitivity |
|---|---|---|---|
| User accounts & credentials | PostgreSQL (`users`) | Relational integrity, unique email/username constraints | Restricted (passwords hashed) |
| Pins, verifications & status logs | PostgreSQL (`pins`, `verifications`, `status_updates`) | Geospatial filtering and ACID transactions for status changes | Public (pins) / Internal (audit logs) |
| Pin photos & thumbnails | Cloud Object Storage + CDN | Offloads binary bandwidth from API server and speeds up mobile loading | Public |
| Moderation flags | PostgreSQL (`flags`) | Links reporters, target pins, and moderator review decisions | Confidential |

### 7.2 Data Model

| Entity | Description | Important attributes | Relationships |
|---|---|---|---|
| `User` | Registered resident, verifier, or moderator | `id`, `fullName`, `email`, `passwordHash`, `role`, `createdAt` | Authors many `Pin`, casts many `Verification` |
| `Pin` | Core geo-tagged problem, update, or cultural landmark | `id`, `authorId`, `type`, `category`, `title`, `description`, `latitude`, `longitude`, `kebele`, `status`, `verificationCount`, `createdAt` | Belongs to `User`; has many `PinPhoto`, `Verification`, `StatusUpdate`, `Flag` |
| `PinPhoto` | Photo evidence or landmark image attached to a pin | `id`, `pinId`, `imageUrl`, `thumbnailUrl`, `caption`, `sortOrder` | Belongs to `Pin` |
| `Verification` | Community vote confirming a report or its resolution | `id`, `pinId`, `userId`, `voteType` (`CONFIRM` \| `RESOLVED`), `createdAt` | Belongs to `Pin` and `User` |
| `StatusUpdate` | Immutable audit log of pin resolution transitions | `id`, `pinId`, `changedById`, `oldStatus`, `newStatus`, `note`, `createdAt` | Belongs to `Pin` and `User` |
| `Flag` | User-submitted report for spam, duplicate, or abuse | `id`, `pinId`, `reporterId`, `reason`, `resolved`, `createdAt` | Belongs to `Pin` and `User` |

```mermaid
erDiagram
    USER ||--o{ PIN : authors
    USER ||--o{ VERIFICATION : submits
    USER ||--o{ STATUS_UPDATE : records
    USER ||--o{ FLAG : reports
    PIN ||--|{ PIN_PHOTO : has
    PIN ||--o{ VERIFICATION : receives
    PIN ||--|{ STATUS_UPDATE : tracks
    PIN ||--o{ FLAG : flagged_by

    USER {
        uuid id PK
        string full_name
        string email UK
        string password_hash
        string role
        timestamp created_at
    }
    PIN {
        uuid id PK
        uuid author_id FK
        string type
        string category
        string title
        text description
        float latitude
        float longitude
        string kebele
        string status
        int verification_count
        timestamp created_at
    }
    PIN_PHOTO {
        uuid id PK
        uuid pin_id FK
        string image_url
        string thumbnail_url
        int sort_order
    }
    VERIFICATION {
        uuid id PK
        uuid pin_id FK
        uuid user_id FK
        string vote_type
        timestamp created_at
    }
    STATUS_UPDATE {
        uuid id PK
        uuid pin_id FK
        uuid changed_by_id FK
        string old_status
        string new_status
        string note
        timestamp created_at
    }
```

### 7.3 Data Lifecycle

- **Creation & Validation:** User submissions are validated against strict schemas and Jimma City geographic bounds (`lat: ~7.62–7.72`, `lng: ~36.78–36.89`, exact polygon/box **TBD** in shared constants). Photos are compressed and stripped of EXIF data before saving.
- **Updates & Resolution:** Pins are immutable in core location once verified, while `status` evolves via `VerificationEngine` or moderator actions, appending a permanent `StatusUpdate` row on every change.
- **Retention & Archival:** Resolved problem pins remain visible on the map with a `RESOLVED` badge for 90 days (configurable) before transitioning to `ARCHIVED` (searchable in history, hidden from default active clutter). Historical & cultural places remain permanently active.
- **Backups:** Automated daily PostgreSQL snapshots retained for 14 days; object storage buckets configured with versioning/lifecycle policies.

### 7.4 Data Integrity

- **Coordinate Bounds Check:** Database `CHECK` constraints and API validators reject coordinates outside the Jimma City bounding box.
- **Uniqueness Constraints:** `UNIQUE (pin_id, user_id, vote_type)` on `verifications` prevents duplicate voting by the same account.
- **Atomic State Transitions:** Verification inserts, `verification_count` increments, and automatic `OPEN -> VERIFIED` status updates execute inside a single PostgreSQL transaction using row-level locking (`SELECT ... FOR UPDATE`) to prevent race conditions.

---

## 8. API and Integration Design

### 8.1 API Conventions

| Concern | Convention |
|---|---|
| API style | RESTful JSON API (`multipart/form-data` for photo uploads) |
| Base path / versioning | `/api/v1` |
| Authentication | `Authorization: Bearer <jwt_access_token>` |
| Authorization | Role-Based Access Control (`RESIDENT`, `MODERATOR`, `ADMIN`) + resource ownership checks |
| Request format | `application/json` or `multipart/form-data` (UTF-8) |
| Response format | Standard JSON envelope: `{ "data": ..., "meta": ... }` |
| Error format | Standard JSON error: `{ "error": { "code": "...", "message": "...", "details": [...] } }` |
| Pagination | Cursor- or page-based (`?page=1&limit=25`) on list endpoints; bounding-box (`?bbox=minLng,minLat,maxLng,maxLat`) on map queries |
| Rate limiting | 100 req/min general read; 10 pin creations/hour per user; 30 verifications/hour per user |

### 8.2 Endpoint Inventory

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Register a new resident account | Public |
| `POST` | `/api/v1/auth/login` | Authenticate user and issue JWT tokens | Public |
| `GET` | `/api/v1/pins` | Query pins by map `bbox`, `type`, `category`, `status`, or search term | Public |
| `POST` | `/api/v1/pins` | Create a new problem report, update, or cultural place with photos | Authenticated (`RESIDENT+`) |
| `GET` | `/api/v1/pins/:id` | Get full pin details, photo gallery, verification count, and status history | Public |
| `POST` | `/api/v1/pins/:id/verify` | Submit a `CONFIRM` or `RESOLVED` community vote | Authenticated (`RESIDENT+`) |
| `PATCH` | `/api/v1/pins/:id/status` | Manually update pin status (`IN_PROGRESS`, `RESOLVED`, `ARCHIVED`) | Author or `MODERATOR+` |
| `POST` | `/api/v1/pins/:id/flag` | Flag a pin as spam, duplicate, or inappropriate | Authenticated (`RESIDENT+`) |
| `GET` | `/api/v1/health` | Service and database health check | Public |

### 8.3 Example API Contract

```http
POST /api/v1/pins/8f14e45f-ceea-467a-9a21-1234567890ab/verify
Content-Type: application/json
Authorization: Bearer <token>
```

Request:

```json
{
  "voteType": "CONFIRM",
  "note": "Passed by Kochi road this morning; the water pipe leak is still active."
}
```

Success response (`200 OK`):

```json
{
  "data": {
    "pinId": "8f14e45f-ceea-467a-9a21-1234567890ab",
    "status": "VERIFIED",
    "verificationCount": 3,
    "userVote": "CONFIRM"
  },
  "message": "Verification recorded; report status updated to VERIFIED"
}
```

Error response (`400 Bad Request`):

```json
{
  "error": {
    "code": "SELF_VERIFICATION_NOT_ALLOWED",
    "message": "You cannot verify a pin that you created."
  }
}
```

### 8.4 External Integrations

| External system | Purpose | Data exchanged | Authentication | Failure / fallback |
|---|---|---|---|---|
| OpenStreetMap Tile Server | Render Jimma City street and landmark map layers | XYZ tile coordinates -> PNG/WebP map tiles | User-Agent / Referer policy (or Mapbox API key **TBD**) | Display cached tiles and switch to List Feed View if tile server times out |
| Nominatim Reverse Geocoding | Auto-fill kebele/neighborhood name from dropped pin coordinates | `lat, lng` -> address/suburb JSON | Custom User-Agent header (1 req/sec rate limit) | Allow user to manually type or select Jimma neighborhood from dropdown |
| Cloud Object Storage (Cloudinary/S3) | Store and serve compressed pin photographs | Image binary -> secure HTTPS CDN URL | API Key / Secret stored in server env vars | Return `503` with retry prompt; never block browsing of existing pins |

---

## 9. Security Architecture

### 9.1 Identity and Access

- **Authentication method:** Email/password registration with `bcrypt` hashing (cost factor 12) issuing short-lived JWT access tokens (15–30 min) and HTTP-only refresh tokens.
- **Authorization model:** Role-Based Access Control (`RESIDENT`, `MODERATOR`, `ADMIN`) combined with ownership checks.
- **Roles and permissions:**
  - *Public (Unauthenticated):* Read pins, view photos, inspect status timelines.
  - *Resident:* Create pins, upload photos, verify others' pins, mark own problem reports as resolved, flag spam.
  - *Moderator / Admin:* Update any pin's status, hide/remove flagged spam, verify and feature official historical/cultural landmarks.
- **Session lifecycle:** Refresh tokens stored securely; revoked upon logout or password reset.

### 9.2 Application Security

- Validate and sanitize all text inputs (`title`, `description`, `note`) on the server using schema validation (Zod/Joi) to prevent SQL injection and stored XSS.
- Strip all EXIF metadata (including embedded GPS tags and device identifiers) from every uploaded photo using `sharp` before storage.
- Enforce CORS restrictions allowing only the official EchoMap Jimma frontend origin.
- Enforce HTTPS/TLS for all client-API and API-storage communication.
- Apply IP- and user-based rate limits on authentication, pin creation, and verification endpoints.

### 9.3 Data Protection

| Data type | Protection | Access restrictions | Retention |
|---|---|---|---|
| User passwords | `bcrypt` salted hash; never logged or returned in API responses | System authentication service only | Until account deletion |
| JWT & Storage API secrets | Environment variables injected at runtime; excluded via `.gitignore` | Production deployment operators only | Rotated quarterly or on compromise |
| Uploaded photo EXIF metadata | Stripped in memory prior to object storage upload | Discarded immediately on upload | Not retained |

### 9.4 Threat Considerations

| Threat | Potential impact | Mitigation | Verification |
|---|---|---|---|
| Fake/spam reports or vote brigading | Cluttered map, false problem statuses | Require authenticated accounts, enforce 1 vote/user/pin, rate-limit submissions, require 3-user quorum for `VERIFIED`, add community flagging | Integration tests for duplicate votes & rate limits |
| Privacy leak via raw smartphone photos | Exposes reporter's exact home coordinates or device metadata | Server-side EXIF stripping on all uploads before saving to CDN | Automated test verifying zero EXIF tags on stored images |
| Out-of-bounds or invalid map pins | Pins placed outside Jimma City | Server-side bounding-box validation + DB `CHECK` constraint | Unit & API tests with coordinates outside Jimma |
| Injection / XSS in pin descriptions | Malicious script execution in map popups | Input schema validation, output escaping in React, strict CSP headers | Security payload test cases in CI |

---

## 10. Error Handling and Reliability

- **Standard Error Format:** All API errors return a consistent JSON structure (`code`, `message`, optional `details`) paired with accurate HTTP status codes (`400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`, `503`).
- **Idempotency & Concurrency:** Verification endpoints handle duplicate clicks gracefully (`409 Conflict` or idempotent current state) and lock the target `Pin` row during count increments.
- **Graceful Degradation:** If reverse geocoding or map tiles fail on a weak mobile connection, users can still submit pins using raw GPS/coordinates and browse reports via the lightweight List Feed View.

| Failure scenario | Expected system behavior | Recovery / alert |
|---|---|---|
| PostgreSQL database unavailable | API returns `503 Service Unavailable` on data endpoints; `/health` reports unhealthy | Automated container restart + uptime alert to engineering team |
| Cloud image upload timeout/failure | Abort pin creation cleanly (no half-created pin without required photo) and return `503` | Client preserves form draft locally so user can tap "Retry" without re-typing |
| Nominatim geocoding rate-limited/down | Skip auto-kebele lookup and leave `kebele` field editable by user | Log warning; pin submission succeeds uninterrupted |
| Invalid coordinates or oversized file | Reject immediately with `400` / `413` and clear user-facing message | Client highlights field and guides user to adjust pin inside Jimma |

---

## 11. Deployment and Infrastructure

### 11.1 Environments

| Environment | Purpose | Data | Access |
|---|---|---|---|
| Local | Developer feature building & unit tests | Local PostgreSQL + seeded Jimma test landmarks | Chara Tolosa, Adil Abde, Muaz Tahir |
| Staging | Pre-release integration & mobile QA | Synthetic reports + curated cultural places | Project team & Mentor (Meti) |
| Production | Live EchoMap Jimma community platform | Live resident submissions & verified landmarks | Public (read) / Authenticated users / Restricted ops |

### 11.2 Deployment Architecture

```mermaid
flowchart TD
    User[Mobile & Desktop Users in Jimma] --> CDN[Edge CDN / Static Host\nFrontend SPA - Adil & Muaz]
    CDN -->|HTTPS /api/v1| API[Managed Web Service\nNode.js Backend - Chara]
    API --> DB[(Managed PostgreSQL\n+ PostGIS)]
    API --> MEDIA[(Cloud Object Storage\n& Image CDN)]
    User -.->|Map Tiles| OSM[OpenStreetMap Tiles]
```

### 11.3 Configuration and Secrets

- Environment-specific variables (`DATABASE_URL`, `JWT_SECRET`, `STORAGE_API_KEY`, `STORAGE_API_SECRET`, `JIMMA_BBOX_BOUNDS`, `VERIFICATION_THRESHOLD`) are managed via hosting provider secret stores and documented with dummy values in `.env.example`.
- `.env` files are strictly ignored in `.gitignore`. Secrets are rotated if any team member's credentials are exposed.

### 11.4 CI/CD and Release Process

1. Developer creates a feature branch from `main` and opens a Pull Request.
2. GitHub Actions automatically installs dependencies and runs ESLint, Prettier checks, TypeScript build, and unit/integration tests.
3. At least one teammate reviews and approves the PR.
4. Merging to `main` triggers automated staging deployment and `/api/v1/health` smoke checks.
5. Tagged releases (`v1.0.0`, etc.) promote the verified build to Production with database migrations executed prior to traffic switch.

---

## 12. Observability and Operations

| Area | Design |
|---|---|
| Application logs | Structured JSON logs (`pino`) capturing request ID, route, status code, latency, and sanitized error stack traces |
| Metrics | Request latency (p50/p95), HTTP 4xx/5xx error rates, daily pin submissions, and photo upload success rate |
| Tracing | Correlation `X-Request-Id` header propagated across API logs |
| Health checks | `GET /api/v1/health` verifying API responsiveness and PostgreSQL connection pool status |
| Alerts | Uptime monitor alerts (email/Telegram webhook) if `/health` fails for > 2 minutes or 5xx spike occurs |
| Audit trail | Immutable `status_updates` table recording who changed a pin's resolution state, when, and why |

---

## 13. Testing Strategy

| Test level | What is tested | Owner / responsibility |
|---|---|---|
| Unit tests | Jimma bounding-box validator, verification threshold state machine, frontend filter/compression helpers | Chara Tolosa (Backend), Adil Abde & Muaz Tahir (Frontend) |
| Integration tests | REST endpoints with test PostgreSQL database, transaction rollbacks, EXIF stripping pipeline | Chara Tolosa |
| API tests | Request validation schemas, HTTP status codes, JWT auth, and RBAC permission boundaries | Chara Tolosa |
| UI tests | Map marker rendering, filter toggles, pin creation form validation, mobile viewport responsiveness | Adil Abde & Muaz Tahir (Frontend Leads) |
| Security tests | Self-verification blocks, rate limits, EXIF removal verification, XSS input sanitization | Chara Tolosa |
| Performance tests | Map clustering with 500+ pins and API response latency under simulated concurrent load | Adil Abde & Chara Tolosa |
| End-to-end tests | Full journeys: Create Pin -> Peer Verify -> Mark Resolved -> View Timeline; Browse Cultural Places | Whole team (Chara, Adil, Muaz) |

Release gating requires 100% pass rate on unit, integration, and critical E2E tests in GitHub Actions before merging to `main`.

---

## 14. Scalability and Performance

- **Expected usage:** Initial pilot targeting 200–1,000 active users in Jimma City, ~50–150 daily active sessions, and 1,000–5,000 total pins in year one.
- **Performance targets:** Map interaction at 60fps on mid-range Android devices; API `GET /api/v1/pins` under 300ms; compressed image thumbnails < 60KB.
- **Database indexing:** Spatial index (GiST on PostGIS geography point or composite B-tree on `(latitude, longitude)`) plus composite indexes on `(status, type, created_at)` for fast map viewport and filter queries.
- **Client optimization:** Client-side image compression before network upload to save user mobile data; marker clustering (`Leaflet.markercluster`) to prevent DOM overload when zooming out over Jimma City.
- **Scaling path:** Stateless API containers allow straightforward horizontal scaling if traffic grows beyond pilot estimates; Redis caching for popular viewport queries can be added post-v1.0 if needed.

---

## 15. Architecture Decisions

### ADR-001: Modular Monolith with PostgreSQL/PostGIS

- **Status:** Accepted
- **Date:** December 1, 2026
- **Context:** EchoMap Jimma requires geospatial bounding-box queries, relational integrity between pins and user verifications, and rapid delivery by a 3-member engineering team.
- **Decision:** Build a single Node.js/TypeScript modular backend backed by PostgreSQL with spatial indexing rather than splitting into microservices.
- **Alternatives:** Microservices architecture; NoSQL document database without native spatial constraints.
- **Consequences:** Enables atomic verification transactions and shared TypeScript contracts with minimal operational overhead.

### ADR-002: Leaflet + OpenStreetMap for Map Rendering

- **Status:** Accepted
- **Date:** December 1, 2026
- **Context:** Target users in Jimma frequently access web apps on budget Android smartphones over variable mobile data connections, and the project needs zero recurring tile licensing fees for v1.0.
- **Decision:** Use Leaflet with OpenStreetMap tiles and marker clustering instead of heavier WebGL-only map SDKs.
- **Alternatives:** Google Maps Platform (high billing risk at scale); Mapbox GL JS (heavier GPU requirement on older mobile devices).
- **Consequences:** Fast load times on low-end devices and zero tile API costs; styling customization is simpler than vector WebGL maps.

### ADR-003: Server-Side EXIF Stripping & Client Image Compression

- **Status:** Accepted
- **Date:** December 1, 2026
- **Context:** Smartphone photos often exceed 4–8MB (slow on mobile data) and contain embedded GPS/device metadata that can compromise resident privacy.
- **Decision:** Compress images on the client before upload and enforce server-side resizing + EXIF metadata removal via `sharp` before storing in cloud object storage.
- **Alternatives:** Uploading raw smartphone photos directly to storage.
- **Consequences:** Faster uploads, lower bandwidth/storage costs, and strong user privacy protection, at the cost of slight CPU usage on the API server during uploads.

---

## 16. Risks, Assumptions, and Open Questions

### 16.1 Risks

| Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|
| Duplicate or spam problem reports cluttering the map | High | Medium | Show nearby open pins within 25m during pin creation, enforce rate limits, and provide community flagging | Chara Tolosa |
| Slow image uploads on weak 3G/4G mobile connections | Medium | High | Resize images on client before upload, cap max size, and show clear upload progress/retry UI | Muaz Tahir (Frontend) |
| Public OSM tile rate-limiting under sudden traffic spikes | Low | Medium | Configure proper tile caching headers, fallback to List Feed View, and keep Mapbox/MapTiler key ready as backup | Adil Abde (Frontend) |
| Inaccurate GPS drift indoors placing pins outside true spot | Medium | Low | Always let users fine-tune their pin via a draggable map crosshair before submitting | Muaz Tahir (Frontend) |

### 16.2 Assumptions

- Most Jimma residents and students accessing EchoMap Jimma will use Android smartphones with modern mobile browsers (Chrome/Firefox). *Validated via mobile device testing during staging.*
- A threshold of 3 independent community confirmations balances trust with timely status updates during the initial city pilot. *To be reviewed after the first 2 weeks of pilot usage.*

### 16.3 Open Questions

| Question | Why it matters | Owner | Due date | Status |
|---|---|---|---|---|
| Should v1.0 support bilingual UI toggles (English & Afaan Oromoo) at launch or in v1.1? | Affects frontend string extraction and cultural place descriptions | Adil Abde & Muaz Tahir | TBD | Open |
| Which cloud object storage provider (Cloudinary free tier vs. Cloudflare R2 / S3) will host production photos? | Determines upload SDK and environment credentials | Chara Tolosa | TBD | Open |
| What exact polygon/bounding-box coordinates define the official Jimma City coverage area? | Governs coordinate validation rules for pin creation | Chara Tolosa | TBD | Open |

---

## 17. Implementation Ownership

| Design area | Responsible person | Reviewer | Status |
|---|---|---|---|
| Architecture overview, Backend APIs & PostgreSQL schema | Chara Tolosa (Team Leader) | Adil Abde & Muaz Tahir | In progress |
| Frontend Map Explorer, Filters, Cultural & Feed views | Adil Abde (Frontend Lead) | Muaz Tahir & Chara Tolosa | Not started |
| Frontend Pin Submission, Photo Compression, Detail & Auth UI | Muaz Tahir (Frontend Lead) | Adil Abde & Chara Tolosa | Not started |
| Media pipeline (EXIF security), CI/CD & Deployment | Chara Tolosa (Team Leader) | Muaz Tahir | Not started |

---

## 18. Approval and Readiness Checklist

Before implementation begins, confirm that the relevant sections are complete.

- [x] System purpose, scope, and actors are clear.
- [x] Functional and non-functional requirements are documented.
- [x] Architecture style and rationale are reviewed.
- [x] Major components and their responsibilities are defined.
- [x] Key workflows and data flows are documented.
- [x] Data model and ownership are reviewed.
- [x] API contracts and external integrations are agreed.
- [x] Authentication, authorization, and data protection are addressed.
- [x] Deployment environments and configuration approach are defined.
- [x] Testing and observability approaches are agreed.
- [x] Major risks, assumptions, and open questions are visible.
- [x] Implementation ownership is assigned.
- [x] Significant architecture decisions are recorded.

### Approval

| Role | Person | Decision | Date |
|---|---|---|---|
| Team Leader, Backend & Architecture Lead | Chara Tolosa | Pending Review | TBD |
| Frontend Lead (Map Explorer & Discovery) | Adil Abde | Pending Review | TBD |
| Frontend Lead (Submission, Verification & Auth UI) | Muaz Tahir | Pending Review | TBD |
| Project Mentor | Meti | Pending Review | TBD |

---

## 19. Maintenance

Update this document whenever a significant architectural decision, component boundary, data model entity, API contract, security control, or deployment provider changes. Keep Mermaid diagrams and endpoint specifications synchronized with the codebase, and log all meaningful updates in **Section 1.1 Revision History**.