# EchoMap Jimma — Team Assignments & Responsibility Matrix

**Team size:** 3 developers + 1 mentor  
**Team lead:** Chara Tolosa (Lucky)  
**Mentor:** Meti

## 1. Team ownership

| Person | Role | Repository | Accountable scope |
|---|---|---|---|
| **Chara Tolosa (Lucky)** | Team Lead / Backend Lead | `echomap-jimma-backend` | Backend, database, auth/RBAC, API contracts, business logic, media, security, infrastructure, integration and deployment |
| **Adil Abde** | User / Client Frontend Lead | `echomap-jimma-frontend` | Public user experience, map, discovery, pin creation, user account/profile, community interactions and responsive UX |
| **Muaz Tahir** | Admin Dashboard Frontend Lead | `echomap-jimma-dashboard` | Admin/moderator dashboard, moderation queues, administrative workflows, user management UI, audit and metrics UI |
| **Meti** | Project Mentor | All three (review only) | Mentorship, architecture/scope review, milestone feedback, risk review and release-readiness sign-off |

## 2. Developer 1 — Chara Tolosa (Lucky): Backend and cross-cutting engineering

### Primary ownership
- Initialize and maintain Backend repository.
- Design modular backend architecture and API conventions.
- PostgreSQL/PostGIS schema, migrations, indexes and seed scripts.
- Authentication, account lifecycle and secure session/token handling.
- Backend RBAC and resource-level authorization.
- Pins, media, confirmations, progress feedback and status history.
- Moderation, flags, duplicate detection/linking and audit logging.
- Heritage and community update APIs.
- Notification service/API when scheduled.
- Image validation, compression/re-encoding and EXIF stripping.
- Rate limiting, validation, centralized errors and structured logs.
- OpenAPI specification and API versioning.
- CI, deployment, database backup/restore and monitoring.
- Coordinate integration between the two clients and Backend.

### Deliverables
- Working Backend repository and setup guide.
- Approved schema and migrations.
- OpenAPI contract used by both clients.
- Auth/RBAC and tested API modules.
- Secure media pipeline.
- Seed data for validated heritage places.
- Deployment and operations documentation.

### Explicitly not owned
- Building the public Frontend screens.
- Building Dashboard screens.
- Making client-only UI decisions without frontend owners.

## 3. Developer 2 — Adil Abde: User / Client Frontend

### Primary ownership
- Initialize and maintain Frontend repository.
- Public landing and map-first home experience.
- Leaflet map, marker rendering and clustering.
- Category/status filters, list/feed and search UI.
- Pin details and history presentation.
- Cultural/historical discovery experience.
- Registration, login, profile and user's submissions.
- Pin creation wizard and location picker.
- Client-side image compression and upload experience.
- Community confirmation and progress-feedback UI.
- Public flag/report-content interaction.
- Responsive design, accessibility and localization UI.
- Frontend loading, empty, error, retry and slow-network states.
- Frontend tests and API integration.

### Deliverables
- Working user-facing Frontend repository.
- Responsive map/list discovery flow.
- Complete submit-pin flow integrated with Backend.
- Pin details, community interactions and heritage views.
- Frontend setup, environment and deployment documentation.

### Explicitly not owned
- Backend authorization logic or database access.
- Admin-only workflows.
- Direct connection to PostgreSQL or object storage secrets.

## 4. Developer 3 — Muaz Tahir: Admin Dashboard Frontend

### Primary ownership
- Initialize and maintain Dashboard repository.
- Protected admin/moderator application shell and navigation.
- Dashboard authentication integration with shared Backend.
- Overview metrics and operational summaries.
- Moderation queue and flag detail/review flows.
- Pin inspection, hide/restore/remove UI based on permissions.
- Administrative status update UI with mandatory reason.
- Heritage contribution review and community update moderation.
- User search and role-management UI for admins.
- Audit log and activity history views.
- Dashboard filters, pagination and responsive layouts.
- Dashboard tests, API integration and deployment documentation.

### Deliverables
- Working Dashboard repository.
- Role-protected admin/moderator routes.
- Moderation and administrative status workflows.
- User/role management screens (admin-only).
- Audit/overview views.
- Dashboard setup, environment and deployment documentation.

### Explicitly not owned
- Creating a separate API or database.
- Enforcing permissions only in the Dashboard UI.
- Direct database access or privileged secrets in browser code.

## 5. Mentor — Meti

- Review product scope and user research.
- Review architecture and major technical decisions.
- Challenge assumptions and identify delivery risks.
- Review milestone demos and acceptance evidence.
- Give feedback on usability and local relevance.
- Review pilot-readiness and provide sign-off recommendation.

Meti is a mentor, not an implementation owner, unless a task is explicitly agreed.

## 6. Responsibility matrix (RACI)

R = Responsible for implementation; A = Accountable; C = Consulted; I = Informed.

| Workstream | Chara | Adil | Muaz | Meti |
|---|---:|---:|---:|---:|
| Product scope / PRD | A/R | C | C | C |
| Backend architecture | A/R | C | C | C |
| Database / migrations | A/R | I | I | C |
| API / OpenAPI | A/R | C | C | C |
| Auth and RBAC enforcement | A/R | C | C | C |
| Public map and discovery | C | A/R | I | C |
| Pin submission UI | C | A/R | I | C |
| Public profile / user flows | C | A/R | I | C |
| Admin Dashboard | C | I | A/R | C |
| Moderation backend | A/R | I | C | C |
| Moderation Dashboard UI | C | I | A/R | C |
| Media pipeline | A/R | C | I | C |
| Client-side image compression | C | A/R | I | I |
| Integration testing | A | R | R | C |
| CI/CD and deployment | A/R | R (Frontend) | R (Dashboard) | C |
| Release readiness | R | R | R | C / review |

## 7. Cross-repository collaboration rules

- Chara publishes API contracts before Adil or Muaz integrate a feature.
- Adil and Muaz must not create independent backend logic or direct database access.
- Chara must notify both frontend developers before breaking API changes.
- Adil and Muaz coordinate shared UI concepts but maintain independent repository ownership.
- Each repository owner maintains its README, `.env.example`, tests and CI.
- Each PR must be reviewed by another developer.
- Mentor Meti reviews major scope/architecture changes and release milestones.

## 8. Handoffs and dependencies

| Backend deliverable | Consumer |
|---|---|
| Auth endpoints + role claims | Frontend and Dashboard |
| Pin list/detail/create APIs | Frontend |
| Media upload endpoint | Frontend |
| Confirmation/progress feedback | Frontend |
| Admin moderation endpoints | Dashboard |
| Admin status/user/role endpoints | Dashboard |
| Heritage/update endpoints | Frontend and Dashboard |
| Notifications API | Frontend; optionally Dashboard |

## 9. Weekly team update

Each developer reports:

```text
Name:
Week / Date:

Completed:
- 

In progress:
- 

Next:
- 

Blockers / decisions needed:
- 

Backend/API dependency:
- 

Evidence:
- PRs, commits, tests, screenshots or demo
```
