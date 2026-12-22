# EchoMap Jimma — Backend Module Inventory

**Project:** EchoMap Jimma  
**Document:** Backend Module Inventory  
**Version:** 2.0  
**Status:** Proposed — requires team/mentor review  
**Owner:** Backend — Chara (Lucky)  
**API Base Path:** `/api/v1`

---

## 1. Purpose

This document defines the proposed backend module organization, responsibilities,
functional capabilities, and integration requirements for EchoMap Jimma.

The objectives are to:

- Provide all required APIs for the Resident Frontend.
- Provide all required APIs for the Admin Dashboard.
- Establish clear backend responsibilities.
- Avoid unnecessary fragmentation of backend modules.
- Centralize authentication and authorization.
- Preserve all identified platform capabilities.
- Establish a consistent architecture for implementation and integration.

This document is an architectural and functional reference. Listing a capability
does not mean it has already been implemented or approved as a final requirement.

---

## 2. Platform Overview

EchoMap Jimma is a community mapping and information platform focused on Jimma.

The platform enables residents and visitors to:

- Discover reported community problems through an interactive map.
- Report local problems and provide their geographic locations.
- Share community updates.
- Confirm reports submitted by other community members.
- Provide feedback about reported problems.
- Discover cultural and historical places.
- Suggest corrections or additions to heritage information.

The platform also provides a protected administrative environment for authorized
moderators and administrators to review reports, manage content, handle flags,
update administrative statuses, and oversee platform activity.

### 2.1 Main Applications

| Application | Main Users | Responsibility |
|---|---|---|
| Resident Frontend | Residents, visitors, public users | Public discovery and community participation |
| Admin Dashboard | Moderators and administrators | Platform operations and administration |
| Backend API | Both applications | Business logic, data, authorization, and integrations |

Both applications communicate with the same Backend API and authoritative database.

### 2.2 High-Level Architecture

```text
              PUBLIC USERS / RESIDENTS
                         |
                         v
                RESIDENT FRONTEND
                         |
                         | HTTPS REST / JSON
                         |
                         v
              +----------------------+
              |                      |
              |     BACKEND API      |
              |                      |
              |  Authentication      |
              |  Users               |
              |  Reports             |
              |  Moderation          |
              |  Notifications       |
              |  Dashboard           |
              |  Audit               |
              |  System              |
              |                      |
              +----------------------+
                         |
                         v
                 PostgreSQL
                    + PostGIS
                         ^
                         |
              +----------------------+
              |     BACKEND API      |
              +----------------------+
                         ^
                         |
                  ADMIN DASHBOARD
                         |
                         v
               MODERATORS / ADMINS

The backend owns business logic, authorization, data access, and API contracts.
Neither frontend application should access PostgreSQL directly.
3. Backend Architecture

The backend will use a modular architecture with eight top-level modules.
3.1 Module Overview

No.
	

Module
	

Main Responsibility

1
	

Auth
	

Authentication and session management

2
	

Users
	

User profiles, roles, permissions, and account management

3
	

Reports
	

Reports, locations, media, confirmations, feedback, and community information

4
	

Moderation
	

Flags, reviews, verification, and content visibility

5
	

Notifications
	

Notification generation, delivery, and read status

6
	

Dashboard
	

Administrative statistics and analytics

7
	

Audit
	

Administrative and sensitive activity records

8
	

System
	

Health checks, configuration, and operational infrastructure

These are top-level organizational modules. Related capabilities should be
implemented as features within their owning module rather than creating a
separate top-level module for every small domain feature.
4. Module Responsibilities
### 4.1 Auth Module

Responsibility: Manage authentication and user access sessions.

Main capabilities:

    User registration.

    User login.

    User logout.

    Access token management.

    Refresh token or session management, depending on the approved strategy.

    Current authenticated user retrieval.

    Authentication validation.

    Password handling and secure credential management.

Proposed API capabilities:

Method
	

Endpoint
	

Description

POST
	

/auth/register
	

Register an account

POST
	

/auth/login
	

Authenticate a user

POST
	

/auth/refresh
	

Refresh an authentication session

POST
	

/auth/logout
	

End an authentication session

GET
	

/auth/me
	

Retrieve the current authenticated user

Authentication strategy, email verification, and session design remain open
decisions until confirmed.
### 4.2 Users Module

Responsibility: Manage user accounts, profiles, roles, and permissions.

Main capabilities:

    Retrieve and update user profiles.

    Retrieve user information.

    Manage account status.

    Assign and manage platform roles.

    Enforce role-based permissions.

    Support administrative user management.

    Retrieve relevant user activity.

Initial proposed roles:

    RESIDENT

    MODERATOR

    ADMIN

Role and permission checks must be enforced by the backend.

A moderator must not automatically receive administrator permissions.

The exact permissions and role-management boundaries must be confirmed before
implementation.
### 4.3 Reports Module

Responsibility: Manage the main community information and mapping resources.

This is the largest functional module. It groups related capabilities under
one domain instead of splitting every report-related feature into a separate
top-level module.
A. Reports and Pins

Main capabilities:

    Create reports.

    Retrieve public reports.

    Retrieve individual report details.

    Update reports where permitted.

    Filter and search reports.

    Retrieve reports by category or status.

    Support geographic report discovery.

    Handle duplicate report review and relationships.

    Maintain report ownership and history.

Proposed report types:

    PROBLEM

    COMMUNITY_UPDATE

    CULTURAL_PLACE

The existing API resource name remains pins.

Examples of API capabilities:

Method
	

Endpoint
	

Description

GET
	

/pins
	

Retrieve reports/pins

POST
	

/pins
	

Create a report/pin

GET
	

/pins/:pinId
	

Retrieve a report

PATCH
	

/pins/:pinId
	

Update a report

GET
	

/pins/nearby
	

Retrieve nearby reports
B. Categories

Main capabilities:

    Retrieve report categories.

    Organize reports by category.

    Support category-based filtering.

    Support category management where authorized.

C. Locations and Geospatial Features

Main capabilities:

    Store geographic coordinates.

    Retrieve report locations.

    Support nearby report queries.

    Support geographic filtering.

    Integrate with PostGIS spatial queries.

    Associate reports with neighborhoods or kebeles where applicable.

The authoritative geographic boundary and initial pilot areas must be confirmed.
D. Media

Main capabilities:

    Upload report photos.

    Associate media with reports.

    Retrieve report media.

    Delete media where permitted.

    Validate uploaded files.

    Store and retrieve media through the selected storage provider.

    Strip EXIF metadata server-side.

The final media provider remains an open decision.
E. Community Confirmations

Main capabilities:

    Allow eligible users to confirm reports.

    Retrieve confirmation information.

    Prevent invalid or duplicate confirmations according to approved rules.

    Maintain confirmation records.

Community confirmation is different from official administrative verification.

The confirmation quorum has not yet been approved.
F. Progress Feedback and Status History

Main capabilities:

    Submit progress feedback.

    Retrieve progress feedback.

    Maintain report status history.

    Preserve previous administrative status changes.

    Associate administrative changes with their responsible actors.

Community feedback must not automatically change administrative report status.
G. Heritage Information

Main capabilities:

    Discover cultural and historical places.

    Retrieve heritage place information.

    Store geographic locations.

    Accept community heritage suggestions.

    Review submitted heritage contributions.

    Maintain source attribution where applicable.

Heritage attribution and review policies require confirmation.
H. Community Updates

Main capabilities:

    Submit community updates.

    Retrieve published updates.

    Manage update visibility.

    Support relevant categories.

    Moderate submitted updates.

Community updates are a report-related content capability, not a separate
top-level backend module.
### 4.4 Moderation Module

Responsibility: Manage content review, flags, verification, and visibility.

Main capabilities:

    Submit and retrieve content flags.

    Review flagged reports and content.

    Investigate reported content.

    Verify reports through authorized administrative processes.

    Approve or reject content where applicable.

    Manage report visibility.

    Hide or remove inappropriate content.

    Review potential duplicate reports.

    Maintain moderation decisions and relevant reasons.

    Support moderation workflows and appeals if approved.

Proposed visibility states:

    PUBLIC

    HIDDEN

    REMOVED

Administrative report status values:

    OPEN

    IN_PROGRESS

    RESOLVED

    ARCHIVED

Visibility and administrative status represent different concepts.

Moderation permissions must be explicitly defined. A moderator must not
automatically have all administrator privileges.
### 4.5 Notifications Module

Responsibility: Generate and manage platform notifications.

Main capabilities:

    Generate notifications for relevant report activities.

    Notify users about moderation decisions.

    Notify users about important administrative changes.

    Track notification read status.

    Retrieve user notifications.

    Mark notifications as read.

Notification channels, priorities, and delivery rules remain open decisions.
### 4.6 Dashboard Module

Responsibility: Provide administrative statistics and platform analytics.

Main capabilities:

    Provide administrative overview statistics.

    Count reports by type and status.

    Show report trends.

    Summarize community confirmation activity.

    Summarize moderation activity.

    Support geographic analytics.

    Support category-based analytics.

    Provide relevant community activity summaries.

Analytics endpoints must enforce administrative permissions.

The dashboard must consume backend APIs rather than access the database directly.
### 4.7 Audit Module

Responsibility: Maintain records of sensitive and important platform activities.

Main capabilities:

    Record sensitive administrative actions.

    Record role changes.

    Record moderation actions.

    Record administrative report status changes.

    Record relevant system events.

    Preserve actor, action, target, timestamp, and relevant context.

    Support authorized audit log retrieval.

Audit records should be append-only from the application's perspective.

Important administrative actions must generate audit records.
### 4.8 System Module

Responsibility: Provide shared application and operational capabilities.

Main capabilities:

    Application health checks.

    Database connectivity checks.

    Operational status information.

    Application configuration.

    System-level service coordination.

    Shared infrastructure integration.

System infrastructure also includes:

    Environment configuration.

    PostgreSQL connection management.

    PostGIS integration.

    Centralized error handling.

    Request validation.

    Logging.

    Security middleware.

    File storage integration.

    API documentation.

    Testing infrastructure.

Not every infrastructure component needs to become a separate business module.
5. Supporting Infrastructure

The following components support all backend modules.

Component
	

Responsibility

Configuration
	

Environment variables and application configuration

Database
	

PostgreSQL connection and query management

PostGIS
	

Geographic data and spatial queries

Middleware
	

Authentication, authorization, validation, and error handling

Validation
	

Validate request bodies, parameters, and query strings

Error Handling
	

Centralized API error responses

Logging
	

Application and operational logging

Security
	

CORS, security headers, rate limiting, and input protection

File Storage
	

Manage uploaded images and media

API Documentation
	

Maintain OpenAPI/Swagger documentation

Testing
	

Unit, integration, and API tests

Shared infrastructure should be reusable across modules.
6. Resident Frontend API Coverage

The Resident Frontend communicates with the backend through the REST API.

Its main capabilities require backend support for:

    Authentication and registration.

    Public interactive map.

    Public report discovery.

    Report creation.

    Report details.

    Photo uploads.

    Community confirmations.

    Progress feedback.

    Community updates.

    Heritage discovery.

    User profile and activity.

    Notifications.

The frontend must not connect directly to PostgreSQL or independently
implement authoritative business rules.
7. Admin Dashboard API Coverage

The Admin Dashboard uses the same backend API.

Its main capabilities require backend support for:

    Administrative authentication.

    Overview and analytics.

    Report management.

    Administrative status management.

    Flag review.

    Content moderation.

    Duplicate report review.

    User management.

    Role and permission management.

    Category management.

    Audit log review.

    Geographic and community activity monitoring.

The dashboard must not bypass backend authorization or access the database directly.
8. Important Platform Business Rules

The following rules must guide implementation:

    Only authenticated and authorized residents can create reports and perform
    protected community actions.

    Public visitors can access publicly available information without receiving
    resident permissions.

    Community confirmation and official administrative verification are
    different concepts.

    Community feedback must not automatically change administrative report status.

    Administrative status changes require a reason.

    Every important administrative action must create an audit record.

    Role and permission checks must happen on the backend.

    A moderator must not automatically have administrator privileges.

    Duplicate report handling must preserve the original report history.

    Uploaded images must have EXIF metadata stripped server-side.

    Geographic restrictions must use a validated boundary.

    Frontend and dashboard must use the same backend API.

    Neither frontend application should access PostgreSQL directly.

    All API routes must follow the /api/v1 prefix.

    API timestamps should use UTC ISO 8601 format.

    Database entities should use UUID identifiers.

8.1 Rules and Decisions Not Yet Approved

The following must not be treated as confirmed requirements:

    A community confirmation quorum of three.

    A fixed 25-meter duplicate detection threshold.

    A specific geographic boundary or pilot kebele list.

    A specific media provider.

    A specific notification channel or priority scheme.

    External municipal system integration as part of the confirmed MVP.

These require explicit team or mentor agreement.
9. Proposed Backend Folder Structure

The backend should follow a modular structure that separates business modules
from shared infrastructure.
backend/
├── src/
│   ├── config/
│   │   ├── database.ts
│   │   ├── env.ts
│   │   └── swagger.ts
│   │
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   ├── rbac.middleware.ts
│   │   └── validation.middleware.ts
│   │
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── reports/
│   │   │   └── features/
│   │   │       ├── categories/
│   │   │       ├── locations/
│   │   │       ├── media/
│   │   │       ├── confirmations/
│   │   │       ├── feedback/
│   │   │       ├── status-history/
│   │   │       ├── heritage/
│   │   │       └── community-updates/
│   │   │
│   │   ├── moderation/
│   │   ├── notifications/
│   │   ├── dashboard/
│   │   ├── audit/
│   │   └── system/
│   │
│   ├── routes/
│   │   └── index.ts
│   │
│   ├── services/
│   │   └── storage/
│   │
│   ├── utils/
│   ├── types/
│   ├── app.ts
│   └── server.ts
│
└── tests/

The exact internal structure of each module may vary according to its complexity.

A module can contain:
module-name/
├── module-name.routes.ts
├── module-name.controller.ts
├── module-name.service.ts
├── module-name.repository.ts
├── module-name.validation.ts
└── module-name.types.ts

Not every module needs every file. Keep the structure proportional to its
complexity.
9.1 Module Organization Rules

    Keep related business functionality inside its owning module.

    Do not create a separate top-level module for every small feature.

    Keep controllers thin.

    Put business logic in services.

    Keep database operations in repositories or the agreed data-access layer.

    Reuse shared middleware and infrastructure.

    Avoid circular dependencies between modules.

    Keep API resource names consistent with the API contract.

Important: The Reports module is an internal organizational name.
The existing API resource name /pins remains unchanged.
10. Open Decisions and Items Requiring Confirmation

The following points must be confirmed before finalizing the corresponding
implementation.

Decision
	

Why It Matters

Jimma geographic boundary
	

Determines valid geographic coverage

Pilot kebeles
	

Defines the initial deployment area

Authentication strategy
	

Determines registration and session design

Email verification
	

Defines account verification behavior

Photo requirement
	

Determines report submission validation

Confirmation quorum
	

Determines community confirmation rules

Author edit/delete policy
	

Defines ownership and content lifecycle

Moderator permissions
	

Defines the boundary between moderation and administration

Map provider
	

Determines map integration

Geocoding provider
	

Determines address and location search

Media provider
	

Determines photo storage and delivery

Supported languages
	

Determines localization requirements

Notification priorities
	

Determines which events trigger notifications

Data retention
	

Defines how long records and media are retained

Prohibited content and appeals
	

Defines moderation policy and appeal processes

Heritage attribution
	

Defines how cultural information sources are credited

Hosting and domain
	

Determines deployment and production infrastructure requirements

These decisions should be documented in DECISIONS_AND_OPEN_QUESTIONS.md
and updated when the team reaches an agreement.
11. API and Integration Rules

To keep development consistent across the team:

    Backend owns the API contract and business logic.

    Frontend and dashboard consume the same API.

    All modules follow the agreed API response and error conventions.

    All protected routes use backend authentication and authorization.

    Database access belongs in repositories or the agreed data-access layer.

    Business logic belongs in services.

    Controllers should remain thin.

    Request validation should happen before business logic executes.

    Database migrations must be version-controlled.

    Important actions must be covered by tests.

    API contract changes must be communicated to frontend and dashboard developers.

    No developer should silently introduce an unapproved business rule.

    API documentation must remain aligned with implemented endpoints.

    API resource names must remain consistent with the agreed API contract.

11.1 API Contract Reference

The API contract is maintained separately in:

ducs/API_CONTRACT.md

The backend module inventory describes responsibilities and organization.
The API contract defines endpoint behavior, request/response conventions,
and integration expectations.

The API base path is:

/api/v1

The module organization must not silently change the API contract.
12. Backend Module Approval Checklist

Use this checklist during implementation and code review.

Module responsibility is clearly defined.
Functionality is placed in the correct top-level module.
Routes follow /api/v1.
Authentication is applied where required.
RBAC permissions are enforced.
Request validation is implemented.
Business logic is handled by services.
Database operations are separated appropriately.
Error handling follows the API conventions.
Sensitive actions generate audit records.
Unit tests are included where appropriate.
Integration tests cover important workflows.
OpenAPI documentation is updated.
Frontend and dashboard integration requirements are communicated.

    No unapproved business rule has been introduced.

13. Document Maintenance

This document represents the proposed backend module inventory and functional
overview of EchoMap Jimma.

It should be updated whenever:

    A new platform capability is approved.

    A backend module is introduced, removed, or significantly changed.

    An actor or permission boundary changes.

    A major business rule is approved.

    An open architectural decision is resolved.

    The API contract changes in a way that affects module responsibilities.

Document status: Working architecture and implementation reference.

Important: Proposed modules, priorities, and unresolved decisions must not
be treated as completed implementation or approved product requirements until
confirmed by the team.
