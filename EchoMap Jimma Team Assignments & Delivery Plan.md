# EchoMap Jimma — Team Assignments & Delivery Plan

**Project:** EchoMap Jimma  
**Version:** 1.0  
**Team size:** 3 Engineering Members + 1 Project Mentor  
**Team Leader:** Chara Tolosa  
**Frontend Leads:** Adil Abde & Muaz Tahir  
**Project Mentor:** Meti  
**Project timeline:** December 2026 – Q1 2027  
**Delivery milestones:** Foundation & Architecture Sign-off → Core Backend & Map UI → End-to-End Integration → Jimma City Pilot MVP v1.0 Release

---

## 1. Purpose

This document distributes the work defined in `task.md` across the **EchoMap Jimma** project team. It identifies task owners, contributors, dependencies, expected outcomes, and verification criteria so every team member understands their responsibilities and deliverables.

Companion documents:

- `task.md` — master task list and project implementation plan.
- `system_design_architecture.md` — technical architecture, data model, and API contracts.
- `git-workflow.md` — branching, commits, pull requests, reviews, and collaboration standards.

## 2. Team Members & Responsibilities

| Member | Role | Primary responsibility | Secondary responsibility | Availability |
|---|---|---|---|---|
| **Chara Tolosa** | Team Leader, Architecture & Backend/Infra Lead | System architecture, REST APIs, PostgreSQL/PostGIS database, EXIF-stripping media pipeline, security, CI/CD, and production deployment | Team coordination, code reviews, and seed data scripts | Full project timeline |
| **Adil Abde** | Frontend Lead (Map & Discovery) | Interactive Jimma City map (`Leaflet`), marker clustering, category/status filters, Cultural & Historical Places directory, and List Feed view | Frontend routing, UI/UX wireframes, and map performance testing | Full project timeline |
| **Muaz Tahir** | Frontend Lead (Submission, Verification & Auth) | Mobile-first pin creation wizard (GPS + draggable crosshair), client-side photo compression, Pin Detail drawer, community verification/resolution UI, and Auth/Profile screens | Reverse geocoding integration, loading/offline states, and E2E testing | Full project timeline |
| **Meti** | Project Mentor | Architectural guidance, milestone gate reviews, scope validation, and release readiness sign-off | Technical risk review and feedback | Scheduled mentor check-ins |

### Responsibility guidelines

- Assign one accountable owner to each task.
- A task owner is responsible for progress and coordination, not isolated from team support.
- Identify shared tasks explicitly.
- Do not assign the same implementation task to multiple people without defining how they will collaborate (e.g., Adil owns map browsing/filtering; Muaz owns pin submission/detail/verification UI).
- Assign work according to skills, availability, dependencies, and project priorities.
- Revisit assignments when scope or availability changes.

## 3. Planning & Timeline

| Phase | Suggested focus | Planned dates | Exit condition |
|---|---|---|---|
| **Phase 1** | Requirements, Jimma user research, repo setup, and architecture/API contracts | Dec 1 – Dec 14, 2026 | Scope, data model, and API contracts approved by Team & Mentor Meti |
| **Phase 2** | Core backend services (Chara) and parallel frontend Map & Submission UIs (Adil & Muaz) | Dec 15, 2026 – Jan 18, 2027 | Backend endpoints pass API tests; Map Explorer and Pin Creation flows work locally |
| **Phase 3** | Full-stack integration, cultural landmark seeding, EXIF security, and mobile QA | Jan 19 – Feb 8, 2027 | Primary workflows (`Create -> Verify -> Resolve` & `Explore Heritage`) work end to end |
| **Phase 4** | Production HTTPS deployment, smoke testing, and documentation sign-off | Feb 9 – Feb 22, 2027 | MVP v1.0 live for Jimma City pilot and signed off by Mentor Meti |

## 4. Chara Tolosa — Team Leader, Architecture & Backend/Infra Lead

**Primary responsibility:** Overall project coordination, system architecture, PostgreSQL/PostGIS data modeling, REST API implementation (`Auth`, `Pins`, `VerificationEngine`, `MediaPipeline`, `Moderation`), security controls, CI/CD, and deployment.  
**Secondary responsibility:** Shared TypeScript contracts (`packages/shared`), Jimma cultural landmark seed scripts, and PR reviews.

### Task 1 — Repository Foundation, Shared Contracts & Database Schema

**Priority:** P0  
**Phase / milestone:** Phase 1  
**Depends on:** None  
**Collaborates with:** Adil Abde & Muaz Tahir

**Objective**

Establish the `echomap-jimma` repository structure, shared TypeScript interfaces, Jimma City geographic bounding-box constants, and PostgreSQL/PostGIS database migrations.

**Scope**

- Initialize repository with `apps/client`, `apps/server`, and `packages/shared`.
- Define shared types (`Pin`, `PinPhoto`, `Verification`, `StatusUpdate`, `User`) and Jimma City coordinate validation rules.
- Implement database migrations for `users`, `pins`, `pin_photos`, `verifications`, `status_updates`, and `flags` with spatial and composite indexes.
- Create seed script containing initial historical and cultural places in Jimma (e.g., Aba Jifar Palace, Jimma Museum, local markets).

**Acceptance / verification criteria**

- `packages/shared` compiles cleanly and is imported by both `client` and `server`.
- Database migrations run cleanly from scratch and seed initial Jimma landmarks.
- Coordinates outside Jimma City bounds are rejected by schema and DB constraints.

**Status:** Not started  
**Evidence:** `packages/shared/`, `apps/server/prisma` or `migrations/`, `scripts/seed.ts`

### Task 2 — Core REST APIs, Verification Engine & EXIF-Stripping Media Pipeline

**Priority:** P0  
**Phase / milestone:** Phase 2  
**Depends on:** Task 1 (Database Schema & Shared Contracts)  
**Collaborates with:** Adil Abde & Muaz Tahir

**Objective**

Build the modular REST API (`/api/v1`) supporting authentication, spatial pin queries, photo optimization/EXIF removal, community verification voting, and atomic resolution status tracking.

**Scope**

- Implement JWT authentication (`register`, `login`) with `bcrypt` hashing and RBAC (`RESIDENT`, `MODERATOR`, `ADMIN`).
- Implement `GET /api/v1/pins` (bounding-box, category, status, and search filtering) and `POST /api/v1/pins`.
- Build `MediaPipeline` using `sharp` to strip EXIF metadata, resize images, generate thumbnails, and upload to cloud object storage.
- Build `VerificationEngine` (`POST /api/v1/pins/:id/verify` and `PATCH /api/v1/pins/:id/status`) enforcing no self-verification, 1 vote per user per type, and automatic `OPEN -> VERIFIED` transition at quorum (3 votes).
- Add rate limiting, input validation, and `POST /api/v1/pins/:id/flag`.

**Acceptance / verification criteria**

- All API endpoints match the contract in `system_design_architecture.md`.
- Unit and integration tests verify atomic verification counts, duplicate-vote blocking, and zero EXIF metadata on uploaded images.

**Status:** Not started  
**Evidence:** `apps/server/src/`, API test suite results

### Task 3 — CI/CD Pipeline, Security Hardening & Production Deployment

**Priority:** P0  
**Phase / milestone:** Phase 3 & Phase 4  
**Depends on:** Task 2 & Frontend Integration  
**Collaborates with:** Adil Abde, Muaz Tahir & Mentor Meti

**Objective**

Configure automated GitHub Actions quality checks, deploy the frontend, backend API, and managed PostgreSQL database over HTTPS, and configure monitoring and backups.

**Scope**

- Set up GitHub Actions workflows for linting, type-checking, automated tests, and build checks on PRs.
- Provision production database, object storage bucket, API hosting, and frontend CDN hosting.
- Configure `GET /api/v1/health` monitoring, `pino` structured logging, and automated daily database backups.

**Acceptance / verification criteria**

- PRs cannot merge to `main` if lint, type-check, or tests fail.
- Live HTTPS production URL passes end-to-end smoke tests on mobile devices.

**Status:** Not started  
**Evidence:** `.github/workflows/`, live deployment URLs, `GET /api/v1/health`

---

## 5. Adil Abde — Frontend Lead (Interactive Map & Discovery)

**Primary responsibility:** Interactive Jimma City map interface, marker clustering, category/status filtering, Cultural & Historical Places discovery view, and searchable List Feed view.  
**Secondary responsibility:** Frontend routing/navigation shell, responsive layout consistency, and map rendering performance testing.

### Task 1 — Frontend App Shell, Routing & Interactive Jimma Map Explorer

**Priority:** P0  
**Phase / milestone:** Phase 1 & Phase 2  
**Depends on:** Chara Tolosa Task 1 (`packages/shared` types & Jimma bounds)  
**Collaborates with:** Muaz Tahir & Chara Tolosa

**Objective**

Initialize the mobile-first React + TypeScript + Tailwind CSS client application and build the primary full-screen interactive map of Jimma City.

**Scope**

- Set up `apps/client` routing and bottom/top mobile navigation (`Map`, `Feed`, `Cultural Places`, `Add Pin`, `Profile`).
- Integrate `Leaflet` + `React-Leaflet` with OpenStreetMap tiles centered and bounded on Jimma City.
- Implement custom color-coded markers and `MarkerCluster` grouping by pin type (`Local Problems`, `Community Updates`, `Historical & Cultural Places`) and status (`OPEN`, `VERIFIED`, `IN_PROGRESS`, `RESOLVED`).
- Connect viewport bounding-box changes to `GET /api/v1/pins` with loading and empty states.

**Acceptance / verification criteria**

- Map loads smoothly on mobile viewports (360px+) and clusters 200+ markers without lag.
- Tapping any map marker opens Muaz's Pin Detail drawer with the selected pin's ID.

**Status:** Not started  
**Evidence:** `apps/client/src/components/map/`, PRs and mobile screenshots

### Task 2 — Category/Status Filter Bar, List Feed View & Cultural Heritage Directory

**Priority:** P0  
**Phase / milestone:** Phase 2 & Phase 3  
**Depends on:** Task 1 (Map Explorer) & Chara Tolosa Task 2 (`GET /api/v1/pins`)  
**Collaborates with:** Muaz Tahir

**Objective**

Build intuitive filtering controls and alternative browsing views so residents and visitors can easily search civic issues and discover Jimma's cultural heritage.

**Scope**

- Build quick filter pills for pin type, sub-category (Roads, Water/Power, Waste, Safety, Heritage), resolution status, and kebele/keyword search.
- Build the **List / Feed View** as a lightweight, low-bandwidth alternative to map panning, including graceful fallback when map tiles time out.
- Build the dedicated **Historical & Cultural Places Directory** highlighting Jimma landmarks with photos, historical context, and "View on Map" deep links.

**Acceptance / verification criteria**

- Filters synchronize cleanly between Map View and List Feed View.
- Users can browse and search seeded Jimma cultural landmarks even on slow connections.

**Status:** Not started  
**Evidence:** `apps/client/src/pages/FeedView.tsx`, `apps/client/src/pages/CulturalPlaces.tsx`

---

## 6. Muaz Tahir — Frontend Lead (Submission, Verification & Auth)

**Primary responsibility:** Mobile-first pin creation workflow (GPS detection + draggable map crosshair + client-side photo compression), Pin Detail drawer, community verification & resolution tracking UI, and user authentication/profile screens.  
**Secondary responsibility:** Nominatim reverse-geocoding helper, offline/network retry handling, and end-to-end user journey QA.

### Task 1 — Mobile Pin Creation Wizard & Client-Side Photo Compression

**Priority:** P0  
**Phase / milestone:** Phase 2  
**Depends on:** Chara Tolosa Task 1 (`packages/shared` validation rules)  
**Collaborates with:** Adil Abde & Chara Tolosa

**Objective**

Build a fast, reliable mobile-first workflow enabling residents to drop a pin in Jimma, attach compressed photo evidence, and publish a report or update in under 45 seconds.

**Scope**

- Build the step-by-step **Create Pin** form supporting `Local Problems`, `Community Updates`, and `Cultural Places`.
- Implement GPS auto-detection with a draggable map crosshair pin-picker bounded to Jimma City (handling GPS permission denial gracefully).
- Integrate Nominatim reverse geocoding to auto-suggest Jimma kebele/neighborhood names with manual override.
- Implement client-side image resizing/compression (targeting <= 400KB per photo, max 3 photos) with previews and local draft preservation on upload failure.

**Acceptance / verification criteria**

- Users can place a pin via GPS or manual drag, attach compressed photos, and submit successfully to `POST /api/v1/pins`.
- Large smartphone photos (4MB+) are compressed cleanly on the client before network transmission.

**Status:** Not started  
**Evidence:** `apps/client/src/components/create-pin/`, PRs and upload tests

### Task 2 — Pin Detail Drawer, Community Verification UI & Auth/Profile Screens

**Priority:** P0  
**Phase / milestone:** Phase 2 & Phase 3  
**Depends on:** Chara Tolosa Task 2 (`Auth`, `Verify`, `Status`, `Flag` APIs) & Adil Abde Task 1  
**Collaborates with:** Adil Abde & Chara Tolosa

**Objective**

Deliver the interactive Pin Detail view, community verification/resolution controls, and user authentication & report-tracking screens.

**Scope**

- Build the **Pin Detail Drawer / Page** displaying the photo gallery, kebele tag, description, verification counter, and chronological resolution status timeline (`StatusUpdate` history).
- Implement interactive **Confirm Report** and **Mark Resolved** buttons (`POST /api/v1/pins/:id/verify`), plus **Flag Pin** modal (`POST /api/v1/pins/:id/flag`), disabling self-verification on a user's own pins.
- Build **Sign In / Register** screens and the **My Reports** profile screen so users can track status updates on pins they created or verified.

**Acceptance / verification criteria**

- Clicking "Confirm Report" updates the verification count and dynamically reflects status changes (`OPEN` -> `VERIFIED` -> `RESOLVED`) in the timeline.
- Unauthenticated users browsing the map are smoothly prompted to log in when attempting to post, verify, or flag.

**Status:** Not started  
**Evidence:** `apps/client/src/components/pin-detail/`, `apps/client/src/pages/Auth.tsx`, `Profile.tsx`

---

## 7. Shared Team Tasks

These tasks require coordination across all three members and our mentor.

### Shared Task 1 — Requirements and Scope Agreement

**Participants:** Chara Tolosa, Adil Abde, Muaz Tahir, Mentor Meti  
**Coordinator:** Chara Tolosa  
**Phase:** Phase 1

**Objective**

Agree on Jimma City user needs, functional/non-functional requirements, geographic bounds, and MVP v1.0 boundaries.

**Verification**

- `task.md` and `system_design_architecture.md` are reviewed and approved.
- Unresolved questions are logged with owners.
- Team and Mentor Meti sign off on MVP v1.0 scope.

### Shared Task 2 — Shared Contracts & UI/API Integration

**Participants:** Chara Tolosa, Adil Abde, Muaz Tahir  
**Coordinator:** Chara Tolosa  
**Phase:** Phase 2 & Phase 3

**Objective**

Connect Adil's Map Explorer and Muaz's Pin Creation/Detail UIs to Chara's live REST APIs and replace temporary mock data with seeded Jimma data.

**Verification**

- Both frontend modules consume `packages/shared` types and live `/api/v1` endpoints.
- Temporary mocks are removed.
- Primary workflows work end to end on local and staging environments.

### Shared Task 3 — End-to-End QA, Mobile Testing & Release Readiness

**Participants:** Chara Tolosa, Adil Abde, Muaz Tahir, Mentor Meti  
**Coordinator:** Chara Tolosa  
**Phase:** Phase 3 & Phase 4

**Objective**

Validate functionality, mobile responsiveness, EXIF privacy stripping, rate limits, and release readiness across Android/desktop devices.

**Verification**

- Critical unit, integration, and E2E tests pass in CI.
- Production HTTPS deployment is verified with seeded Jimma cultural landmarks.
- Release checklist in `task.md` is signed off by the team and Mentor Meti.

---

## 8. Ownership Summary

| Area / component | Accountable owner | Contributors / backup | Related phases |
|---|---|---|---|
| Project leadership & mentor coordination | **Chara Tolosa** | Adil Abde, Muaz Tahir (Reviewed by **Meti**) | All Phases |
| System architecture & shared TypeScript contracts | **Chara Tolosa** | Adil Abde, Muaz Tahir | Phase 0, 3, 4 |
| Interactive Jimma map, clustering, filters & Cultural/Feed views | **Adil Abde** | Muaz Tahir | Phase 2, 7, 8, 10 |
| Pin creation wizard, client photo compression, Pin Detail & Auth UI | **Muaz Tahir** | Adil Abde | Phase 2, 7, 8, 10 |
| Backend REST APIs, Verification Engine & Moderation | **Chara Tolosa** | — | Phase 5, 6, 9 |
| PostgreSQL/PostGIS database, migrations & seed data | **Chara Tolosa** | Adil Abde (cultural site content) | Phase 4, 6, 13 |
| Media pipeline, EXIF stripping & cloud object storage | **Chara Tolosa** | Muaz Tahir (client compression) | Phase 6, 8, 9 |
| End-to-end testing & mobile responsiveness QA | **Muaz Tahir** & **Adil Abde** | Chara Tolosa | Phase 10, 11 |
| CI/CD, observability & production deployment | **Chara Tolosa** | Adil Abde, Muaz Tahir | Phase 12, 13, 14 |
| Documentation (`README`, `task`, `architecture`, `team_assignment`, `git-workflow`) | **Chara Tolosa** | Adil Abde, Muaz Tahir | Phase 0, 15, 16 |

---

## 9. Dependency Order

```text
Requirements & Jimma City scope (All + Mentor Meti)
        ↓
Architecture, DB schema & shared TypeScript contracts (Chara Tolosa)
        ↓
┌──────────────────────────────────┬──────────────────────────────────┐
│ Backend REST APIs, Auth,         │ Frontend Map Explorer, Filters & │
│ Verification & Media Pipeline    │ Pin Submission / Detail / Auth   │
│ (Chara Tolosa)                   │ (Adil Abde & Muaz Tahir)         │
└──────────────────────────────────┴──────────────────────────────────┘
        ↓
Full-stack API integration & Jimma cultural landmark seeding (All)
        ↓
Unit, integration, security (EXIF/RBAC) & E2E mobile testing (All)
        ↓
Production HTTPS deployment, smoke tests & Mentor review (Chara + Meti)
```

*Note:* Adil and Muaz can build frontend components immediately in parallel with Chara's backend API implementation by mocking against the agreed `packages/shared` TypeScript interfaces and endpoint contracts in `system_design_architecture.md`.

---

## 10. Working Rules

1. **Ownership means accountability, not isolation.** Team members support one another across frontend and backend boundaries.
2. **Agree on shared contracts before dependent implementation begins.** All request/response shapes live in `packages/shared`.
3. **Do not silently change shared APIs, schemas, or interfaces.** Notify the team before altering any endpoint or DTO.
4. **Review important changes before merging.** Frontend PRs between Adil and Muaz should cross-review each other, with Chara reviewing shared contract/API integrations.
5. **Integrate continuously.** Connect real API endpoints early rather than waiting until the final week.
6. **Prioritize a complete working flow over many disconnected features.** Focus on `Drop Pin -> Upload Photo -> Verify -> Track Resolution` first.
7. **Communicate blockers as soon as they appear.**
8. **Record evidence for completed work:** commits, PRs, test outputs, screenshots, or documents.
9. **Keep `task.md` status accurate.** Do not mark incomplete work as `[x]`.
10. **Prepare concise milestone updates for Mentor Meti.**

---

## 11. Definition of Done

A task is complete only when:

- Implementation, design, research, or documentation is actually finished.
- Acceptance and verification criteria pass.
- Relevant tests or peer reviews are completed.
- Dependencies and limitations are documented.
- Work is committed and pushed to GitHub.
- Related documentation is updated.
- Another teammate can understand or use the result.
- The task tracker (`task.md`) reflects the correct status.

---

## 12. Team Progress Update

Each member (**Chara Tolosa**, **Adil Abde**, **Muaz Tahir**) provides a short update using this format:

```text
Person: [Chara Tolosa / Adil Abde / Muaz Tahir]
Date:

Completed:
- [Work completed]

Next:
- [Next planned work]

Blockers:
- [Current blocker, or None]

Need from:
- [Teammate / Mentor Meti / decision]

Evidence:
- [Task, commit, PR, test, design, or document link]
```

---

## 13. Final Team Principle

> **The team should build one coherent, reliable platform for Jimma City, with clear ownership, shared contracts, and continuous collaboration.**

The final project makes it clear:

- What **Chara Tolosa**, **Adil Abde**, and **Muaz Tahir** are each responsible for.
- How frontend and backend tasks depend on one another via `packages/shared`.
- How the components fit together to serve Jimma residents and visitors.
- How the team and Mentor **Meti** verify that EchoMap Jimma works end to end.