# EchoMap Jimma — Task Management & Implementation Plan

**Project:** EchoMap Jimma  
**Project type:** Web (Mobile-First Progressive Web Application)  
**Team Leader:** Chara Tolosa  
**Team Members:** Chara Tolosa (Team Leader, Architecture & Backend/Infra Lead), Adil Abde (Frontend Lead), Muaz Tahir (Frontend Lead)  
**Project Mentor:** Meti  
**Version:** 1.0  
**Status:** Planning  
**Target milestone or release:** MVP v1.0 — Q1 2027 (Jimma City Pilot Release)

---

## 1. Purpose

This document is the master implementation checklist for **EchoMap Jimma**. It defines the work required to plan, design, build, test, integrate, document, and deliver the project.

### Project overview

Residents and visitors of Jimma City lack a unified, location-aware platform to report neighborhood infrastructure issues, share timely local updates, and explore the city's rich historical and cultural landmarks. Intended for Jimma residents, students, community leaders, and local visitors, **EchoMap Jimma** provides an interactive, community-powered map where users can pin locations, upload photo evidence, verify peer reports, and track problem resolution from submission to completion. The expected outcome is faster community awareness, crowd-verified local reporting, and greater visibility into Jimma's civic needs and cultural heritage.

### Product scope

**In scope**
- Interactive map of Jimma City supporting geo-pinned submissions across three core categories: Local Problems (e.g., potholes, water outages, waste, streetlights), Community Updates, and Historical & Cultural Places (e.g., Aba Jifar Palace, Jimma Museum, local markets).
- Pin creation workflow with photo uploads, category tagging, descriptions, and GPS/manual map coordinate selection.
- Community verification system (upvotes/confirmations and "Still Active" / "Resolved" status checks) and resolution tracking timeline.
- Filtering, search, and category toggles on the map and list views.
- User authentication and basic moderation/flagging controls to prevent spam and duplicate pins.

**Out of scope**
- Native iOS and Android app store binaries (v1.0 targets mobile-first responsive web).
- Direct automated API integration with municipal government ERP/dispatch systems (resolution tracking is community- and admin-updated in v1.0).
- Real-time turn-by-turn voice navigation or offline map tile downloading.

### Core project principle

> Empower Jimma City residents to document civic issues and preserve local heritage through simple, photo-verified, location-accurate community collaboration.

## 2. Status, Priority, and Ownership

### Task status

- `[ ]` Not started
- `[-]` In progress
- `[x]` Completed
- `[!]` Blocked
- `[?]` Needs a decision

### Priority

- **P0 — Critical:** Required for the agreed first usable release.
- **P1 — High:** Important for a complete and reliable release.
- **P2 — Medium:** Valuable, but can follow core functionality.
- **P3 — Low:** Optional improvement or future work.

### Task ownership

Every task has one accountable owner. Contributors may assist, and shared tasks explicitly identify everyone involved.

- **Chara Tolosa** — Team Leader, System Architecture, Backend APIs, Database & Deployment Lead
- **Adil Abde** — Frontend Lead (Interactive Jimma Map, Filters, Discovery Views & State Management)
- **Muaz Tahir** — Frontend Lead (Pin Submission Flow, Client Photo Compression, Verification UI & Auth/Profile Screens)
- **Meti** — Project Mentor (Milestone & Architecture Reviewer)

## 3. Phase 0 — Project Foundation

- [ ] **P0** Create the `echomap-jimma` project repository with `main` as the default branch. *(Owner: Chara Tolosa)*
- [ ] **P0** Add `README.md`, `task.md`, `team_assignment.md`, `system_design_architecture.md`, and `git-workflow.md`. *(Owner: Chara Tolosa)*
- [ ] **P0** Add `.gitignore` and `.env.example` (covering database URL, map tile/geocoding keys, and cloud image storage keys). *(Owner: Chara Tolosa)*
- [ ] **P1** Add contribution guidelines, license, and documentation directories. *(Owner: Chara Tolosa)*
- [ ] **P1** Configure formatting (Prettier), linting (ESLint), and development scripts. *(Owners: Adil Abde & Muaz Tahir)*
- [ ] **P0** Initialize the frontend client (`apps/client`) and backend API (`apps/server`) applications. *(Owners: Adil Abde, Muaz Tahir & Chara Tolosa)*
- [ ] **P0** Establish shared types, constants (Jimma bounding box coordinates, pin categories, resolution statuses), and conventions. *(Owner: Chara Tolosa)*
- [ ] **P1** Configure development, testing, and build environments. *(Owner: Chara Tolosa)*

### Suggested repository structure

```text
echomap-jimma/
├── apps/
│   ├── client/          # Mobile-first web frontend & map UI (Adil Abde & Muaz Tahir)
│   └── server/          # REST API, auth, verification & media endpoints (Chara Tolosa)
├── packages/
│   └── shared/          # Shared TypeScript types, categories, Jimma geo-bounds, validators
├── docs/
│   ├── architecture/
│   ├── research/
│   ├── decisions/
│   └── api/
├── scripts/             # Seed scripts for Jimma landmarks & test reports
├── tests/               # Integration & E2E test suites
├── .github/
├── README.md
├── task.md
├── system_design_architecture.md
├── team_assignment.md
└── git-workflow.md
```

## 4. Phase 1 — Research & Product Definition

### Problem and user research

- [ ] **P0** Describe the problem being solved (fragmented reporting of local utility/road issues on social media with no map context or resolution tracking, alongside under-documented cultural landmarks). *(Owner: Chara Tolosa)*
- [ ] **P0** Identify the target users and their needs (Jimma residents reporting neighborhood issues, university students/visitors discovering historical sites, and community moderators verifying updates). *(Owner: Adil Abde)*
- [ ] **P0** Gather evidence that the problem exists (survey local residents/students and review existing Telegram/Facebook community groups in Jimma). *(Owners: Chara Tolosa, Adil Abde, Muaz Tahir)*
- [ ] **P1** Identify the context in which users experience the problem (mobile devices on cellular connections, outdoors on-site when spotting an issue or landmark). *(Owner: Muaz Tahir)*
- [ ] **P1** Document current alternatives and limitations (word-of-mouth, general social media posts that lack location pins, searchability, or status updates). *(Owner: Adil Abde)*
- [ ] **P1** Define the value the proposed product should provide (single map-first hub combining civic accountability, live local alerts, and cultural discovery). *(Owner: Chara Tolosa)*

### Requirements

- [ ] **P0** Define functional requirements (pin creation, photo upload, map/list browsing, peer verification, resolution status updates). *(Owner: Chara Tolosa)*
- [ ] **P0** Define non-functional requirements (fast load times on 3G/4G mobile networks, compressed image uploads, responsive mobile UI). *(Owners: Adil Abde & Muaz Tahir)*
- [ ] **P0** Define project constraints and assumptions (Jimma City geographic boundaries, low-bandwidth image optimization, bilingual/multilingual readiness for Afaan Oromoo, Amharic, and English). *(Owner: Chara Tolosa)*
- [ ] **P1** Define measurable success criteria (e.g., pin submission under 45 seconds, map initial load under 3 seconds on 4G, >= 30 seeded cultural sites and test civic reports). *(Owner: Chara Tolosa)*
- [ ] **P1** Prioritize requirements for the first release. *(Owner: Chara Tolosa; Reviewer: Meti)*
- [ ] **P1** Record unresolved questions and decisions (e.g., anonymous viewing vs. required login for posting/verifying, verification threshold count). *(Owner: Chara Tolosa)*

### Research questions

- [ ] What user problem needs to be addressed?
- [ ] What solutions already exist in Jimma or Ethiopia?
- [ ] What are the technical constraints (bandwidth, GPS accuracy, image storage costs)?
- [ ] What are the security and privacy considerations (stripping photo EXIF metadata, preventing targeted harassment)?
- [ ] What performance and reliability are expected?
- [ ] What accessibility or localization needs exist (English, Afaan Oromoo, Amharic labels)?
- [ ] What assumptions still need validation?

## 5. Phase 2 — Product Planning & UX

### User journey

```text
Resident spots a local issue, update, or cultural landmark in Jimma
    ↓
User opens EchoMap Jimma on mobile or desktop
    ↓
User taps "Add Pin", selects category, confirms map location, uploads photo & description
    ↓
System compresses photo, validates coordinates within Jimma, and publishes the pin
    ↓
Nearby users view the pin on the map, verify its accuracy, and track resolution updates
    ↓
User receives status updates (Open → Verified → In Progress → Resolved) or explores more pins
```

### Product and UX tasks

- [ ] **P0** Define the main user flows (Explore Map, Submit Pin, Verify/Confirm Report, Update Resolution Status, Discover Cultural Places). *(Owners: Adil Abde & Muaz Tahir)*
- [ ] **P0** Identify required screens, pages, or interfaces. *(Owners: Adil Abde & Muaz Tahir)*
- [ ] **P0** Define navigation and information hierarchy (map-first home view with quick category filter pills and floating "Add Pin" button). *(Owner: Adil Abde)*
- [ ] **P1** Create wireframes or prototypes. *(Owners: Adil Abde & Muaz Tahir)*
- [ ] **P1** Define loading, empty, error, and success states (e.g., GPS permission denied fallback to manual map drag). *(Owner: Muaz Tahir)*
- [ ] **P1** Consider responsive behavior and accessibility (touch-friendly map controls, high-contrast status badges). *(Owners: Adil Abde & Muaz Tahir)*
- [ ] **P1** Review the proposed UX with the team, mentor (Meti), or target users in Jimma. *(Owners: Chara Tolosa, Adil Abde, Muaz Tahir)*

## 6. Phase 3 — Architecture & Technical Design

- [ ] **P0** Choose the project architecture. *(Owner: Chara Tolosa)*
- [ ] **P0** Select the required technologies and services. *(Owners: Chara Tolosa, Adil Abde, Muaz Tahir)*
- [ ] **P0** Define application and module boundaries. *(Owner: Chara Tolosa)*
- [ ] **P0** Define how components communicate. *(Owner: Chara Tolosa)*
- [ ] **P0** Design the data model. *(Owner: Chara Tolosa)*
- [ ] **P0** Define API or interface contracts. *(Owner: Chara Tolosa)*
- [ ] **P1** Identify external dependencies and integrations. *(Owners: Adil Abde & Chara Tolosa)*
- [ ] **P1** Document security and privacy boundaries. *(Owner: Chara Tolosa)*
- [ ] **P1** Record important technical decisions (ADRs) and review with Mentor Meti. *(Owner: Chara Tolosa)*

### Architecture record

```text
Project architecture:
Client-server modular monolith web application with a mobile-first single-page frontend and a RESTful backend API backed by a geospatial relational database and object storage for photos.

Applications / services:
- apps/client: Responsive React/TypeScript web application with interactive map canvas (Owners: Adil Abde & Muaz Tahir)
- apps/server: Node.js/TypeScript REST API handling auth, pins, verifications, media, and status history (Owner: Chara Tolosa)
- Database: PostgreSQL with PostGIS (or indexed latitude/longitude) for geospatial queries (Owner: Chara Tolosa)
- Media Storage: Cloud object storage (Cloudinary / S3-compatible bucket) for compressed, EXIF-stripped pin photos (Owner: Chara Tolosa)

Main components:
- Map Explorer & Filter Engine (renders clustered markers by category & status — Adil Abde)
- Pin Submission & Photo Uploader (client-side image compression + coordinate picker — Muaz Tahir)
- Verification & Resolution Tracker (tracks unique user confirmations and status transitions — Chara Tolosa & Muaz Tahir)
- Cultural & Historical Directory (curated and community-contributed heritage pins — Adil Abde)

Communication:
JSON over HTTPS REST APIs; multipart/form-data or pre-signed URLs for photo uploads.

Data storage:
PostgreSQL for users, pins, verifications, status logs, and flags; Object Storage for optimized images.

External integrations:
OpenStreetMap / Leaflet tile provider and Nominatim reverse geocoding (bounded to Jimma City).

Important constraints:
Must perform smoothly on intermittent mobile data; uploaded images must be resized/compressed before storage and stripped of sensitive EXIF GPS/device data.
```

## 7. Phase 4 — Data Model & Shared Contracts

- [ ] **P0** Identify the main data entities (`User`, `Pin`, `PinPhoto`, `Verification`, `StatusUpdate`, `Flag`). *(Owner: Chara Tolosa)*
- [ ] **P0** Define relationships and ownership. *(Owner: Chara Tolosa)*
- [ ] **P0** Define validation rules (coordinates within Jimma bounding box, allowed categories, max photo size/count). *(Owner: Chara Tolosa)*
- [ ] **P0** Define shared types and interfaces. *(Owner: Chara Tolosa)*
- [ ] **P0** Define API request and response structures. *(Owner: Chara Tolosa)*
- [ ] **P1** Define error formats and status codes. *(Owner: Chara Tolosa)*
- [ ] **P1** Define migrations and seed data (initial historical/cultural sites of Jimma). *(Owner: Chara Tolosa)*
- [ ] **P1** Document changes that affect dependent components. *(Owner: Chara Tolosa)*

### EchoMap Jimma conceptual data model

```text
Pin
├── id (UUID)
├── authorId (FK -> User.id)
├── type (ENUM: 'PROBLEM' | 'UPDATE' | 'CULTURAL_PLACE')
├── category (ENUM: 'ROAD_INFRASTRUCTURE' | 'WATER_POWER' | 'WASTE_SANITATION' | 'SAFETY' | 'COMMUNITY_NEWS' | 'HISTORICAL_SITE' | 'CULTURAL_LANDMARK')
├── title (string, 5–120 chars)
├── description (text, 10–1000 chars)
├── latitude (float, validated within Jimma bounds)
├── longitude (float, validated within Jimma bounds)
├── kebeleOrNeighborhood (optional string, e.g., Kochi, Hermata, Ginjo, Jiren)
├── status (ENUM: 'OPEN' | 'VERIFIED' | 'IN_PROGRESS' | 'RESOLVED' | 'ARCHIVED')
├── verificationCount (integer, default 0)
├── photos (1..N -> PinPhoto: id, url, thumbnailUrl, caption)
├── verifications (0..N -> Verification: id, pinId, userId, voteType ['CONFIRM' | 'RESOLVED'], createdAt)
├── statusHistory (1..N -> StatusUpdate: id, pinId, changedBy, oldStatus, newStatus, note, createdAt)
├── createdAt (timestamp)
└── updatedAt (timestamp)
```

## 8. Phase 5 — Core Business Logic

- [ ] **P0** Identify the core operations the system must support. *(Owner: Chara Tolosa)*
- [ ] **P0** Define business rules and validation. *(Owner: Chara Tolosa)*
- [ ] **P0** Implement the main service or domain logic. *(Owner: Chara Tolosa)*
- [ ] **P0** Handle invalid and incomplete input. *(Owner: Chara Tolosa)*
- [ ] **P0** Handle important edge cases (duplicate pins within 25 meters, self-verification prevention, spam rate limiting). *(Owner: Chara Tolosa)*
- [ ] **P1** Add audit or activity records (`StatusUpdate` log for every resolution state change). *(Owner: Chara Tolosa)*
- [ ] **P1** Document assumptions and limitations. *(Owner: Chara Tolosa)*

### Core operations specification

```text
Operation: CreatePin
Purpose: Publish a new local problem, community update, or cultural place pin on the Jimma map.
Input: userId, type, category, title, description, latitude, longitude, kebeleOrNeighborhood, photoFiles[]
Validation: Authenticated user; coordinates fall within Jimma City bounding box; valid category for pin type; at least 1 photo required for PROBLEM reports; max 3 photos (<= 5MB each).
Processing: Compress and strip EXIF metadata from photos, upload to storage, check nearby pins for potential duplicate warning, insert Pin record with initial status 'OPEN', create initial StatusUpdate entry.
Output: Created Pin object with photo URLs and coordinates (HTTP 201).
Possible errors: 400 (out-of-bounds coordinates / invalid file type), 401 (unauthenticated), 413 (image too large), 429 (rate limit exceeded).
Acceptance criteria: Pin immediately appears on the map at the exact dropped coordinates with its thumbnail and category icon.
```

```text
Operation: VerifyPinAndTrackResolution
Purpose: Allow residents to confirm a report's accuracy or vote that a problem has been resolved.
Input: pinId, userId, voteType ('CONFIRM' | 'RESOLVED'), optional evidencePhoto/note
Validation: User cannot verify their own pin; one active vote per voteType per user per pin.
Processing: Record Verification; increment verificationCount; automatically transition Pin status from 'OPEN' to 'VERIFIED' once threshold (e.g., 3 community confirmations) is reached; if 'RESOLVED' threshold is met or author/moderator confirms fix, transition status to 'RESOLVED' and append StatusUpdate.
Output: Updated Pin status, verificationCount, and StatusUpdate history (HTTP 200).
Possible errors: 400 (self-verification or duplicate vote), 404 (pin not found).
Acceptance criteria: Verification count updates atomically and status badge changes automatically when threshold is met.
```

## 9. Phase 6 — Backend / Core Services

- [ ] **P0** Initialize the server and REST API structure. *(Owner: Chara Tolosa)*
- [ ] **P0** Configure environment variables. *(Owner: Chara Tolosa)*
- [ ] **P0** Configure PostgreSQL database and image storage connections. *(Owner: Chara Tolosa)*
- [ ] **P0** Implement Auth, Pins, Media Upload (EXIF stripping), Verification, Status Tracking, and Moderation modules. *(Owner: Chara Tolosa)*
- [ ] **P0** Implement API endpoints. *(Owner: Chara Tolosa)*
- [ ] **P0** Add request/input validation (Zod/Joi schemas). *(Owner: Chara Tolosa)*
- [ ] **P0** Add centralized error handling. *(Owner: Chara Tolosa)*
- [ ] **P1** Add role-based authorization (Resident, Moderator, Admin). *(Owner: Chara Tolosa)*
- [ ] **P1** Add logging and monitoring. *(Owner: Chara Tolosa)*
- [ ] **P1** Document setup and API usage. *(Owner: Chara Tolosa)*

### API planning table

| Method | Endpoint | Purpose | Owner | Status |
|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` & `/login` | Register and authenticate residents | Chara Tolosa | `[ ]` |
| `GET` | `/api/v1/pins` | List/filter pins by bounding box, type, category, or status | Chara Tolosa | `[ ]` |
| `POST` | `/api/v1/pins` | Create a new geo-pinned problem, update, or cultural place | Chara Tolosa | `[ ]` |
| `GET` | `/api/v1/pins/:id` | Retrieve full pin details, photos, verifications, and status log | Chara Tolosa | `[ ]` |
| `POST` | `/api/v1/pins/:id/photos` | Upload, strip EXIF, and optimize photo attachments for a pin | Chara Tolosa | `[ ]` |
| `POST` | `/api/v1/pins/:id/verify` | Submit a community confirmation or resolution vote | Chara Tolosa | `[ ]` |
| `PATCH` | `/api/v1/pins/:id/status` | Update resolution progress (`IN_PROGRESS`, `RESOLVED`) | Chara Tolosa | `[ ]` |
| `POST` | `/api/v1/pins/:id/flag` | Flag spam, duplicate, or inappropriate content for review | Chara Tolosa | `[ ]` |

## 10. Phase 7 — Frontend / Client Application

- [ ] **P0** Initialize the mobile-first web client application (`React + TypeScript + Tailwind CSS`). *(Owners: Adil Abde & Muaz Tahir)*
- [ ] **P0** Configure routing and navigation (Map View, List Feed, Cultural Guide, Submit Pin, Profile). *(Owner: Adil Abde)*
- [ ] **P0** Establish reusable UI components (`MapMarker`, `PinCard`, `StatusBadge`, `PhotoGallery`, `VerificationButton`). *(Owners: Adil Abde & Muaz Tahir)*
- [ ] **P0** Implement the interactive Jimma map (`Leaflet`) with marker clustering, search, and category filters. *(Owner: Adil Abde)*
- [ ] **P0** Implement the Cultural & Historical Places discovery view and List/Feed view. *(Owner: Adil Abde)*
- [ ] **P0** Implement the pin creation flow (GPS detect + draggable map pin + client-side photo compression & preview). *(Owner: Muaz Tahir)*
- [ ] **P0** Implement Pin Detail drawer/page, Verification & Resolution voting UI, and User Auth/My Reports screens. *(Owner: Muaz Tahir)*
- [ ] **P0** Connect the client to backend API services. *(Owners: Adil Abde, Muaz Tahir & Chara Tolosa)*
- [ ] **P0** Implement loading skeletons, offline/network error banners, and empty states. *(Owner: Muaz Tahir)*
- [ ] **P1** Implement responsive layouts and review accessibility/usability across low-end Android devices. *(Owners: Adil Abde & Muaz Tahir)*

### Screen / interface checklist

- [ ] **Interactive Jimma Map Home:** Full-screen map centered on Jimma City with category toggles (Problems, Updates, Cultural Places), status filters, and marker clusters. *(Owner: Adil Abde)*
- [ ] **Pin Detail Drawer / Page:** Displays photo carousel, location/kebele tag, description, verification counter, "Verify Report" / "Mark Resolved" actions, and chronological resolution timeline. *(Owner: Muaz Tahir)*
- [ ] **Create Pin Form & Location Picker:** Step-by-step form to choose pin type, drag pin on map or use current GPS, upload/compress photos, and submit. *(Owner: Muaz Tahir)*
- [ ] **Cultural & Historical Discovery View:** Curated list and map layer highlighting Jimma's heritage sites with historical summaries and visitor photos. *(Owner: Adil Abde)*
- [ ] **Feed / List View:** Searchable, sortable list of recent reports and local updates for users preferring text/list browsing over map panning. *(Owner: Adil Abde)*
- [ ] **User Auth & My Reports Screen:** Sign in/register and track status changes on pins created or verified by the user. *(Owner: Muaz Tahir)*
- [ ] **Empty, Loading, and Error States:** Clear prompts when no pins match filters, map tile loading indicators, and retry prompts for weak connections. *(Owner: Muaz Tahir)*

## 11. Phase 8 — Integrations & Real-Time Features

- [ ] **P0** Integrate interactive map library (Leaflet + React-Leaflet) with OpenStreetMap tiles bounded to Jimma City. *(Owner: Adil Abde)*
- [ ] **P0** Integrate client-side image compression (`browser-image-compression` / Canvas) and server-side cloud image storage (`sharp` + Cloudinary/S3). *(Owners: Muaz Tahir & Chara Tolosa)*
- [ ] **P0** Protect map and storage API credentials via environment variables. *(Owner: Chara Tolosa)*
- [ ] **P1** Integrate reverse geocoding (Nominatim) to auto-suggest Jimma neighborhood/kebele names from coordinates. *(Owner: Muaz Tahir)*
- [ ] **P1** Handle map tile timeouts, upload retries, and graceful fallback when geolocation is unavailable. *(Owners: Adil Abde & Muaz Tahir)*
- [ ] **P1** Document fallback behavior for slow connections (progressive image loading and low-res thumbnails). *(Owner: Muaz Tahir)*

## 12. Phase 9 — Authentication, Security & Privacy

- [ ] **P0** Identify sensitive data and protected operations (user credentials, exact reporter identity if posting sensitive civic issues, photo EXIF metadata). *(Owner: Chara Tolosa)*
- [ ] **P0** Define authentication requirements (JWT/session tokens for creating pins, verifying reports, and updating statuses; public read access for browsing). *(Owner: Chara Tolosa)*
- [ ] **P0** Define authorization and access rules (only pin authors or moderators can mark their own report resolved directly; community resolution requires verification quorum). *(Owner: Chara Tolosa)*
- [ ] **P0** Validate incoming data and sanitize text inputs against XSS/SQL injection. *(Owner: Chara Tolosa)*
- [ ] **P0** Strip EXIF metadata (camera serials, hidden timestamps/locations) from all uploaded photos via `sharp`. *(Owner: Chara Tolosa)*
- [ ] **P0** Protect credentials and environment secrets, and enforce secure frontend token handling. *(Owners: Chara Tolosa & Muaz Tahir)*
- [ ] **P1** Add rate limiting on pin creation, photo uploads, and verification endpoints to prevent spam. *(Owner: Chara Tolosa)*
- [ ] **P1** Define data retention, moderation, and deletion rules for resolved or flagged posts. *(Owner: Chara Tolosa)*

## 13. Phase 10 — Testing

### Unit testing

- [ ] Test Jimma City geographic bounding-box validation logic. *(Owner: Chara Tolosa)*
- [ ] Test verification threshold and automatic status transition rules (`OPEN` -> `VERIFIED` -> `RESOLVED`). *(Owner: Chara Tolosa)*
- [ ] Test frontend filter state, form validation, and client image compression helpers. *(Owners: Adil Abde & Muaz Tahir)*
- [ ] Test image validation (MIME type, file size limits) and EXIF removal. *(Owner: Chara Tolosa)*

### Integration testing

- [ ] Test `POST /api/v1/pins` with photo upload and database persistence. *(Owner: Chara Tolosa)*
- [ ] Test `GET /api/v1/pins` spatial bounding-box and category/status query filtering. *(Owner: Chara Tolosa)*
- [ ] Test `POST /api/v1/pins/:id/verify` concurrency and duplicate vote prevention. *(Owner: Chara Tolosa)*
- [ ] Test frontend-backend API integration across map filters, pin submission, and verification flows. *(Owners: Adil Abde & Muaz Tahir)*

### End-to-end testing

- [ ] Test primary user journey: open map -> filter category -> drop pin in Jimma -> upload photo -> view published pin. *(Owner: Muaz Tahir)*
- [ ] Test verification & resolution journey: second user verifies report -> status updates to `VERIFIED` -> resolution is confirmed -> timeline reflects `RESOLVED`. *(Owner: Muaz Tahir)*
- [ ] Test cultural discovery journey: filter by Historical & Cultural Places -> open landmark details -> view photos and location. *(Owner: Adil Abde)*

### Failure testing

- [ ] Pin dropped outside Jimma City boundaries. *(Owner: Chara Tolosa)*
- [ ] Unsupported file format or oversized photo upload. *(Owner: Muaz Tahir)*
- [ ] Network interruption mid-upload on mobile connection. *(Owner: Muaz Tahir)*
- [ ] Browser GPS permission denied by user. *(Owner: Adil Abde)*
- [ ] Duplicate verification vote from the same user account. *(Owner: Chara Tolosa)*
- [ ] Unauthorized attempt to modify another user's pin status. *(Owner: Chara Tolosa)*

## 14. Phase 11 — Integration & Quality Review

- [ ] **P0** Connect frontend map, pin submission forms, and detail views to live backend APIs. *(Owners: Adil Abde, Muaz Tahir & Chara Tolosa)*
- [ ] **P0** Replace temporary mock pins with seeded Jimma cultural landmarks and live database queries. *(Owners: Adil Abde & Chara Tolosa)*
- [ ] **P0** Verify shared TypeScript types and API contracts between `client` and `server`. *(Owner: Chara Tolosa)*
- [ ] **P0** Run all primary workflows end to end on both mobile and desktop viewports. *(Owners: Chara Tolosa, Adil Abde, Muaz Tahir)*
- [ ] **P0** Resolve critical integration failures. *(Owners: Chara Tolosa, Adil Abde, Muaz Tahir)*
- [ ] **P1** Review map rendering performance with 200+ markers (verify clustering). *(Owner: Adil Abde)*
- [ ] **P1** Review accessibility, contrast, and mobile touch targets. *(Owners: Adil Abde & Muaz Tahir)*
- [ ] **P1** Confirm that documentation matches the implementation and conduct pre-release review with Mentor Meti. *(Owner: Chara Tolosa)*

## 15. Phase 12 — Observability & Maintenance

- [ ] Track application and API errors (centralized `pino` error logging). *(Owner: Chara Tolosa)*
- [ ] Track API latency and image upload duration. *(Owner: Chara Tolosa)*
- [ ] Monitor database and storage health/quotas (`GET /api/v1/health`). *(Owner: Chara Tolosa)*
- [ ] Track flagged/reported spam pins for moderator review. *(Owner: Chara Tolosa)*
- [ ] Avoid logging raw user passwords, tokens, or unnecessary personal data. *(Owners: Chara Tolosa, Adil Abde, Muaz Tahir)*

## 16. Phase 13 — Deployment & Release

- [ ] **P0** Choose deployment environment (Vercel/Netlify for frontend, Render/Railway/VPS for API and PostgreSQL). *(Owner: Chara Tolosa)*
- [ ] **P0** Configure production environment variables and secrets. *(Owner: Chara Tolosa)*
- [ ] **P0** Deploy database, run migrations, and seed initial Jimma historical & cultural places. *(Owner: Chara Tolosa)*
- [ ] **P0** Deploy backend API and frontend client with HTTPS enabled. *(Owners: Chara Tolosa, Adil Abde, Muaz Tahir)*
- [ ] **P0** Verify the deployed application on mobile devices in Jimma. *(Owners: Chara Tolosa, Adil Abde, Muaz Tahir)*
- [ ] **P0** Run production smoke tests (browse map, create test pin, verify, resolve). *(Owners: Chara Tolosa, Adil Abde, Muaz Tahir)*
- [ ] **P1** Configure automated daily database backups. *(Owner: Chara Tolosa)*
- [ ] **P1** Document deployment and rollback steps. *(Owner: Chara Tolosa)*
- [ ] **P1** Prepare v1.0 release notes. *(Owner: Chara Tolosa)*

## 17. Phase 14 — CI/CD

- [ ] Configure GitHub Actions workflow on pull requests and pushes to `main`. *(Owner: Chara Tolosa)*
- [ ] Install dependencies with caching. *(Owner: Chara Tolosa)*
- [ ] Run formatting and lint checks. *(Owners: Adil Abde & Muaz Tahir)*
- [ ] Run unit and integration test suites. *(Owner: Chara Tolosa)*
- [ ] Build `client` and `server` bundles to verify zero compilation errors. *(Owners: Chara Tolosa, Adil Abde, Muaz Tahir)*
- [ ] Block merges to `main` when required checks fail. *(Owner: Chara Tolosa)*

## 18. Phase 15 — Documentation

- [ ] Project overview and goals (`README.md`). *(Owner: Chara Tolosa)*
- [ ] Local installation and setup guide. *(Owner: Chara Tolosa)*
- [ ] Environment variable reference (`.env.example` + docs). *(Owner: Chara Tolosa)*
- [ ] Architecture overview and Jimma geo-bounds specification (`system_design_architecture.md`). *(Owner: Chara Tolosa)*
- [ ] Frontend component & map UI guide. *(Owners: Adil Abde & Muaz Tahir)*
- [ ] REST API documentation and data model diagram. *(Owner: Chara Tolosa)*
- [ ] Testing instructions and seed data guide. *(Owners: Adil Abde, Muaz Tahir & Chara Tolosa)*
- [ ] Deployment and moderation guide. *(Owner: Chara Tolosa)*
- [ ] Known limitations (v1.0 scope boundaries). *(Owner: Chara Tolosa)*
- [ ] Contribution, team assignments, and Git workflow (`team_assignment.md`, `git-workflow.md`). *(Owner: Chara Tolosa)*

## 19. Phase 16 — Release Readiness

- [ ] Core requirements (pinning, photo upload, verification, resolution tracking, cultural places) are implemented.
- [ ] Critical unit, integration, and E2E tests pass.
- [ ] No known release-blocking defects remain.
- [ ] Security, EXIF stripping, rate limits, and access rules are reviewed.
- [ ] Production deployment and mobile responsiveness are verified.
- [ ] Documentation is up to date.
- [ ] Database backup and rollback plan are in place.
- [ ] Team (Chara Tolosa, Adil Abde, Muaz Tahir) and Mentor (Meti) sign-off is recorded.

## 20. MVP / First Release Definition

**First release (EchoMap Jimma v1.0) must include:**

- [ ] Interactive map of Jimma City with category filtering (`Problems`, `Updates`, `Cultural Places`) and marker clustering.
- [ ] Geo-pinned report/place creation with GPS or manual map placement, title, description, and compressed photo uploads.
- [ ] Community verification voting (`Confirm` / `Mark Resolved`) with automatic status progression (`Open` -> `Verified` -> `Resolved`).
- [ ] Resolution tracking timeline showing status updates on each pin.
- [ ] Seeded directory of key Jimma historical and cultural landmarks alongside community-submitted places.
- [ ] User authentication, EXIF metadata stripping, and basic spam flagging.
- [ ] End-to-end tested mobile-first web deployment accessible over HTTPS.

**Not included in the first release:**

- Native Android/iOS app store packages.
- Direct automated ticket routing to Jimma municipal office internal software.
- Offline map caching or turn-by-turn routing.
- Gamified leaderboards or reward points system.

## 21. Definition of Done

A task is complete only when all applicable conditions are met:

1. Implementation, design, or documentation is finished.
2. Acceptance criteria pass.
3. Relevant tests or reviews are completed.
4. Dependencies and limitations are documented.
5. Work is committed and pushed to GitHub.
6. Related documentation is updated.
7. The work is integrated with dependent components.
8. Another teammate can understand or use the result.

## 22. Daily Team Update

Each contributor (Chara Tolosa, Adil Abde, Muaz Tahir) updates the team using this format:

```text
Person: [Chara Tolosa / Adil Abde / Muaz Tahir]
Date:

Yesterday:
- What did I complete?

Today:
- What am I working on?

Blockers:
- What is preventing progress?

Dependencies:
- What do I need from another person?

Evidence:
- Related task, commit, PR, test, or design link.
```

## 23. Priority Rule

```text
Requirements and Jimma City scope
    ↓
Architecture, geo-bounds, and shared contracts
    ↓
Core backend APIs (Pins, Media, Verification, Status Tracking)
    ↓
Primary mobile-first map and pin-creation UX (Frontend: Adil & Muaz)
    ↓
Component integration and cultural landmark seeding
    ↓
Testing, EXIF privacy, and rate-limit security
    ↓
Deployment
    ↓
Polish and optional enhancements
```

## 24. Decision Gates

### Gate 1 — Project definition
- [ ] Jimma resident/visitor problem and users are understood.
- [ ] Functional and non-functional requirements are documented.
- [ ] First-release MVP scope is approved by Team & Mentor Meti.

### Gate 2 — Architecture
- [ ] Map provider, storage, and database stack are agreed.
- [ ] Data model (`Pin`, `Verification`, `StatusUpdate`) and API contracts are agreed.
- [ ] Team responsibilities (Chara Tolosa, Adil Abde, Muaz Tahir) and dependencies are clear.

### Gate 3 — Core implementation
- [ ] Backend APIs (Chara) and frontend map/submission views (Adil & Muaz) are implemented.
- [ ] Core pin-create -> verify -> resolve workflow works locally.
- [ ] Basic unit and integration tests pass.

### Gate 4 — Integrated product
- [ ] Frontend, backend, map tiles, and image storage communicate reliably.
- [ ] Main user journeys work end to end on mobile and desktop browsers.
- [ ] Critical failures (bad coordinates, failed uploads, duplicate votes) are handled.

### Gate 5 — Release ready
- [ ] Quality and security checks pass.
- [ ] Deployment is verified with seeded Jimma cultural sites.
- [ ] Documentation is complete.
- [ ] Team sign-off (Chara Tolosa, Adil Abde, Muaz Tahir) and Mentor review (Meti) are recorded.

## 25. Final Project Principle

> **Build the smallest reliable platform that helps Jimma City residents report local problems, verify community updates, and showcase cultural heritage—making every pin, verification, and resolution transparent and traceable.**