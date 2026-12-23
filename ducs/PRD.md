# EchoMap Jimma — Product Requirements Document (PRD)

| Field                     | Value                                       |
| ------------------------- | ------------------------------------------- |
| Product                   | EchoMap Jimma                               |
| Version                   | 1.0                                         |
| Status                    | Consolidated draft for team/mentor approval |
| Product type              | Mobile-first responsive web platform / PWA  |
| Pilot                     | Jimma City, Ethiopia                        |
| Target release            | Q1 2027                                     |
| Product owner / team lead | Chera Tolosa (Lucky)                        |
| Mentor                    | Meti                                        |

## 1. Executive summary

EchoMap Jimma is a community-powered, location-aware platform that helps residents and visitors discover what is happening around Jimma City. It combines three experiences in one place:

1. **Local Problems:** Report issues such as potholes, water interruptions, waste accumulation, damaged streetlights and other neighborhood infrastructure concerns.
2. **Community Updates:** Share timely local announcements, alerts and useful neighborhood information.
3. **Historical & Cultural Places:** Discover and contribute information about Jimma's historical sites, cultural landmarks, markets and places of local significance.

Users can place pins on an interactive map, attach photo evidence, browse nearby information, confirm whether a report is accurate or still active, and follow transparent progress updates. Moderators and administrators use a separate Dashboard to manage content, flags, users and administrative status changes.

EchoMap is a community information and reporting platform. Unless a formal partnership and integration is established, it must not imply that a report has been officially received, accepted or acted on by a municipal authority.

## 2. Problem statement

Information about local infrastructure issues and neighborhood updates is often scattered across conversations and social media posts. Such posts may lack precise locations, structured categories, evidence, searchability, verification and a visible history of progress. Meanwhile, cultural and historical information can be difficult for residents and visitors to discover in one location.

EchoMap Jimma aims to provide a unified, map-first space for structured local reporting, community awareness and cultural discovery.

These problem statements are product hypotheses and should be validated through interviews or surveys with Jimma residents, students, community leaders and visitors before the pilot.

## 3. Product vision

Make Jimma easier to understand, explore and improve by giving people a shared, location-aware view of civic issues, community updates and local heritage.

### Product principles

- **Location first:** Information should be attached to a meaningful geographic location.
- **Community powered:** Residents can contribute and validate information.
- **Transparent:** Show who updated a status, when it changed and whether it is community-reported or administratively confirmed.
- **Safe by design:** Protect users' identities, location data and uploaded media.
- **Accessible:** Work well on mobile devices and constrained cellular connections.
- **Locally relevant:** Reflect Jimma's neighborhoods, languages, culture and geography.

## 4. Goals and non-goals

### Goals

- Allow residents to submit a local problem with a location and supporting details in under 45 seconds in a typical connected session.
- Provide an interactive map and list view for discovering relevant pins.
- Enable users to confirm report accuracy and indicate whether a problem remains active.
- Provide a transparent progress history without conflating community votes with official resolution.
- Make Jimma's historical and cultural places discoverable.
- Give moderators/admins tools to review reports, flags, users and status changes.
- Support mobile-first use and efficient media handling on intermittent connections.
- Prepare the interface for Afaan Oromoo, Amharic and English.

### Non-goals for MVP v1.0

- Native Android or iOS store applications.
- Direct automated integration with municipal ERP, dispatch or utility systems.
- Guaranteeing that a municipal authority will act on a community report.
- Offline map tile downloads or full offline operation.
- Turn-by-turn voice navigation.
- Real-time emergency dispatch or a replacement for official emergency services.
- Complex public social networking, private messaging or a general-purpose chat system.

## 5. Target users and roles

| User type           | Description                         | Primary capabilities                                                                                             |
| ------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Public visitor      | Unauthenticated resident or visitor | Browse public map, search, filters, public pin details and heritage content                                      |
| Registered resident | Authenticated user                  | Create eligible pins, upload evidence, confirm reports, submit status feedback, flag content, manage own profile |
| Moderator           | Trusted content reviewer            | Review flags, hide/remove policy-violating content, manage duplicate reports, escalate cases                     |
| Administrator       | Platform operator                   | All moderator capabilities, manage users/roles, configure categories, manage content and administrative status   |
| System              | Backend services                    | Validate data, enforce permissions, store audit history, run rate limits and notifications                       |

**Important:** A user role in EchoMap grants platform permissions only. It does not represent municipal authority or official government status.

## 6. Core user journeys

### 6.1 Explore Jimma

1. Visitor opens the application.
2. The map centers on the supported Jimma City area.
3. User selects categories/status filters or searches by keyword/neighborhood.
4. User selects a map marker or feed card.
5. The detail view displays description, photos, location, author display information, timestamps, verification summary and status history.

### 6.2 Submit a local problem

1. Registered user selects **Add Pin**.
2. User chooses **Local Problem** and a relevant subtype.
3. User enters a short title and description.
4. User uses GPS or manually places the pin on the map.
5. User attaches at least one photo where feasible/required by the final policy.
6. The client compresses the image; the backend validates and strips EXIF metadata.
7. Backend checks for nearby potential duplicates and warns the user before publication.
8. User submits; the backend creates the pin with initial community status `OPEN`.
9. The pin appears in map/list results after successful publication.

### 6.3 Confirm a report

1. Registered user opens a problem pin they did not create.
2. User selects **Confirm this report** if it is accurate.
3. Backend records one eligible confirmation per user per pin.
4. The report's confirmation count and verification state update.
5. The user can later indicate whether the issue is still active or appears resolved.

### 6.4 Report progress / resolution feedback

1. User visits an existing problem pin.
2. User submits **Still active** or **Appears resolved** feedback.
3. Backend records the feedback separately from the report's official/admin status.
4. The system updates community feedback totals.
5. Only an authorized moderator/admin can apply an administrative status such as `IN_PROGRESS` or `RESOLVED`, with a reason and audit record.
6. Public detail view clearly identifies the source of each status update.

### 6.5 Discover heritage

1. User selects Historical & Cultural Places.
2. User browses map markers or a curated list.
3. User opens a place to see description, photos, location and available historical/cultural context.
4. Authenticated users may suggest corrections or submit additional material, subject to moderation.

### 6.6 Moderate content

1. Moderator signs in to the separate Dashboard.
2. Moderator reviews flagged items and duplicate suggestions.
3. Moderator inspects evidence and history.
4. Moderator takes an allowed action with a reason.
5. Backend records the action in an audit log.
6. The public Frontend reflects the resulting permitted state.

## 7. Functional requirements

Priority: **P0** required for MVP core; **P1** important for a complete pilot; **P2** future enhancement.

### 7.1 Map and discovery

| ID     | Priority | Requirement                                                                          |
| ------ | -------- | ------------------------------------------------------------------------------------ |
| MAP-01 | P0       | Display an interactive map focused on the validated Jimma City service area.         |
| MAP-02 | P0       | Render pins for Local Problems, Community Updates and Historical & Cultural Places.  |
| MAP-03 | P0       | Support category and status filters.                                                 |
| MAP-04 | P0       | Provide a list/feed alternative to map browsing.                                     |
| MAP-05 | P1       | Support keyword search and neighborhood/kebele filtering where reliable data exists. |
| MAP-06 | P1       | Cluster markers at low zoom levels and avoid loading all records at once.            |
| MAP-07 | P1       | Provide loading, empty, network-error and permission-denied states.                  |

### 7.2 Pin creation and management

| ID     | Priority | Requirement                                                                                             |
| ------ | -------- | ------------------------------------------------------------------------------------------------------- |
| PIN-01 | P0       | Authenticated users can create eligible pins.                                                           |
| PIN-02 | P0       | Each pin has a type, category, title, description and coordinates.                                      |
| PIN-03 | P0       | Users can select location using GPS or manual map placement.                                            |
| PIN-04 | P0       | Backend validates coordinates against the approved Jimma service-area geometry.                         |
| PIN-05 | P0       | Problem reports support photo evidence; exact photo requirement and exception policy must be confirmed. |
| PIN-06 | P0       | Users can view pin details and chronological history.                                                   |
| PIN-07 | P1       | Warn about nearby likely duplicates and allow users to open/support an existing pin.                    |
| PIN-08 | P1       | Authors can edit limited fields on their own pins while preserving audit history.                       |
| PIN-09 | P1       | Users can flag inappropriate, misleading, duplicate or unsafe content.                                  |

### 7.3 Community verification and progress

| ID     | Priority | Requirement                                                                                             |
| ------ | -------- | ------------------------------------------------------------------------------------------------------- |
| VER-01 | P0       | Registered users can confirm an eligible report they did not create.                                    |
| VER-02 | P0       | A user can have at most one active confirmation per pin.                                                |
| VER-03 | P0       | Users can submit separate `STILL_ACTIVE` or `APPEARS_RESOLVED` feedback.                                |
| VER-04 | P0       | Confirmation and resolution feedback are distinct from administrative status.                           |
| VER-05 | P0       | Backend records status history with actor, timestamp, old/new state and reason.                         |
| VER-06 | P0       | Only authorized roles can set administrative progress statuses.                                         |
| VER-07 | P1       | Configure and display a community confirmation threshold; threshold does not imply official resolution. |

### 7.4 Community updates

| ID     | Priority | Requirement                                                                          |
| ------ | -------- | ------------------------------------------------------------------------------------ |
| UPD-01 | P0       | Registered users can create a community update with location, title and description. |
| UPD-02 | P0       | Community updates are visibly distinguished from problem reports.                    |
| UPD-03 | P1       | Moderators can review, hide or remove policy-violating updates.                      |
| UPD-04 | P1       | Support time-sensitive expiry/archival for outdated updates.                         |

### 7.5 Historical and cultural places

| ID     | Priority | Requirement                                                              |
| ------ | -------- | ------------------------------------------------------------------------ |
| HER-01 | P0       | Display curated historical/cultural place pins and detail pages.         |
| HER-02 | P0       | Store name, description, location and optional media/source attribution. |
| HER-03 | P1       | Allow authenticated users to suggest new places or corrections.          |
| HER-04 | P1       | Moderators can approve or reject community-submitted heritage content.   |
| HER-05 | P1       | Record content provenance and attribution where known.                   |

### 7.6 Authentication, profile and access

| ID      | Priority | Requirement                                                                   |
| ------- | -------- | ----------------------------------------------------------------------------- |
| AUTH-01 | P0       | Support account registration, login, logout and session/token lifecycle.      |
| AUTH-02 | P0       | Protect all write operations with authentication.                             |
| AUTH-03 | P0       | Enforce role-based authorization in the Backend, not only in UI routes.       |
| AUTH-04 | P0       | Public users can browse permitted public information without signing in.      |
| AUTH-05 | P1       | Users can view and update permitted profile fields and their own submissions. |
| AUTH-06 | P1       | Provide secure account recovery if email delivery is configured.              |

### 7.7 Administration Dashboard

| ID     | Priority | Requirement                                                                      |
| ------ | -------- | -------------------------------------------------------------------------------- |
| ADM-01 | P0       | Dashboard has a separate repository and deployment from the Frontend.            |
| ADM-02 | P0       | Dashboard authenticates against the same Backend as the Frontend.                |
| ADM-03 | P0       | Backend verifies moderator/admin role on every privileged operation.             |
| ADM-04 | P0       | Moderators can view and process flagged content.                                 |
| ADM-05 | P0       | Authorized administrators can apply administrative status updates with a reason. |
| ADM-06 | P1       | Administrators can manage users and roles with audit logging.                    |
| ADM-07 | P1       | Dashboard provides searchable/filterable pin and moderation queues.              |
| ADM-08 | P1       | Dashboard provides basic operational metrics and activity summaries.             |
| ADM-09 | P1       | Dashboard can manage curated heritage content and community update moderation.   |

### 7.8 Notifications and localization

| ID     | Priority | Requirement                                                                                 |
| ------ | -------- | ------------------------------------------------------------------------------------------- |
| NOT-01 | P1       | Notify users about meaningful events affecting their submissions or moderation actions.     |
| NOT-02 | P1       | Provide an in-app notification center.                                                      |
| NOT-03 | P2       | Add push/email notifications after delivery channels and consent are confirmed.             |
| LOC-01 | P1       | Prepare localization for Afaan Oromoo, Amharic and English.                                 |
| LOC-02 | P1       | Keep user-generated content in its original language; do not silently machine-translate it. |
| LOC-03 | P2       | Consider additional languages based on pilot research and capacity.                         |

## 8. Business rules

### 8.1 Pin types and categories

Three top-level types:

- `PROBLEM`
- `COMMUNITY_UPDATE`
- `CULTURAL_PLACE`

Example category families (final taxonomy should be validated with local users):

- Problems: `ROAD_INFRASTRUCTURE`, `WATER_POWER`, `WASTE_SANITATION`, `STREETLIGHT`, `PUBLIC_SAFETY`, `OTHER`
- Updates: `COMMUNITY_NEWS`, `PUBLIC_NOTICE`, `LOCAL_ALERT`, `EVENT`, `OTHER`
- Heritage: `HISTORICAL_SITE`, `CULTURAL_LANDMARK`, `MARKET`, `OTHER`

The backend must validate that a category is valid for the selected type.

### 8.2 Status model — critical distinction

Do not use a single vote count to automatically mark a real-world problem resolved.

**Community verification state:**

- `UNCONFIRMED`
- `COMMUNITY_CONFIRMED`

A configurable quorum (initial proposal: three distinct eligible users) may move a report from `UNCONFIRMED` to `COMMUNITY_CONFIRMED`. This only means the community has corroborated the report; it is not an official finding.

**Administrative progress status:**

- `OPEN`
- `IN_PROGRESS`
- `RESOLVED`
- `ARCHIVED`

Rules:

- A new problem starts as `OPEN`.
- Community confirmations do not automatically set `IN_PROGRESS` or `RESOLVED`.
- A moderator/admin may set `IN_PROGRESS` or `RESOLVED` only with a reason.
- The public UI must label administrative status source, for example `Platform moderator update`, and must not label it `Municipally verified` unless that is actually true.
- `ARCHIVED` is a visibility/lifecycle state, not a claim that the problem was fixed.
- Community feedback `STILL_ACTIVE` and `APPEARS_RESOLVED` is stored separately and displayed as feedback.

### 8.3 Voting and anti-abuse rules

- Users cannot confirm their own problem report.
- One active confirmation per user per pin.
- One active progress-feedback choice per user per pin; users may update their choice, with history/audit as appropriate.
- Backend enforces uniqueness and transaction safety.
- Rate-limit submissions, flags and votes.
- Do not expose private user details in public responses.
- Suspected duplicates should be linked or merged through a moderator-controlled workflow; preserve the original records and audit history.

### 8.4 Duplicate detection

For a new problem report:

- Search for active problem pins within a configurable distance and time window.
- Return a warning with nearby candidate pins before creating a new report.
- Allow the user to open an existing report and confirm/support it.
- Do not automatically merge records solely because they are geographically close.

The initial 25-meter radius in earlier planning is a proposal, not a validated final threshold. Make it configurable and tune it using pilot observations.

### 8.5 Location rules

- The system must use an approved Jimma City boundary polygon or authoritative service-area geometry.
- A rough latitude/longitude rectangle must not be treated as the final municipal boundary.
- GPS may be inaccurate; allow manual placement and show a location accuracy hint.
- Store coordinates consistently (WGS84 / EPSG:4326 unless the architecture decision specifies otherwise).
- Do not publish a user's live device location; only publish the pin location they intentionally submit.

## 9. Non-functional requirements

| Area            | Requirement                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Performance     | Target initial usable map experience under 3 seconds on a representative 4G connection; measure and refine during testing. |
| Responsiveness  | Mobile-first layouts with usable tablet and desktop experiences.                                                           |
| Low bandwidth   | Paginated/bounded API queries, image thumbnails, lazy loading and client-side compression.                                 |
| Security        | HTTPS in production, validated inputs, secure password hashing, authorization checks, rate limiting and secret management. |
| Privacy         | Minimize personal data; strip image EXIF metadata; provide clear public/private field boundaries.                          |
| Reliability     | Centralized error handling, health checks, structured logs and backups.                                                    |
| Accessibility   | Keyboard-accessible controls, labels, adequate contrast and non-map list alternatives.                                     |
| Maintainability | Three independent repositories, documented API contracts, tests and CI.                                                    |
| Localization    | Translation-ready interface with Afaan Oromoo, Amharic and English planned for MVP/pilot.                                  |
| Data integrity  | Database constraints, transactions for voting/status changes and auditable administrative actions.                         |

## 10. Privacy, safety and moderation

- Strip EXIF metadata, including GPS/device metadata, from images before public storage or delivery.
- Do not expose email, phone number, authentication identifiers or private profile fields in public pin responses.
- Use display names or pseudonyms in public views according to the final profile policy.
- Provide reporting/flagging and moderation review.
- Define prohibited content and handling for personal accusations, harassment, private addresses, faces, minors and sensitive locations.
- Provide a removal/correction process for unsafe or inaccurate content.
- Retain audit events for privileged actions without exposing internal details publicly.
- Establish a data retention and account deletion policy before public pilot.
- Do not present user-generated content as official municipal communication.

## 11. Success metrics

Initial targets are hypotheses and should be confirmed after user research:

| Metric               | Initial target / measurement                                                     |
| -------------------- | -------------------------------------------------------------------------------- |
| Submission usability | Median eligible problem-pin submission time under 45 seconds                     |
| Map performance      | Usable initial map experience under 3 seconds on representative 4G               |
| Core flow completion | Users can complete Explore → View → Confirm / Feedback without assistance        |
| Report quality       | Percentage of problem pins with valid coordinates and useful descriptions/photos |
| Duplicate rate       | Percentage of reports identified as duplicates after moderation                  |
| Moderation           | Median time from flag submission to review                                       |
| Reliability          | API availability/error rate and failed upload rate during pilot                  |
| Heritage coverage    | Curated Jimma heritage places with validated location and source/description     |
| Adoption             | Active contributors, returning users and useful pins during pilot                |

Do not claim targets have been achieved until telemetry or testing demonstrates them.

## 12. MVP release acceptance criteria

MVP v1.0 is ready for pilot only when:

- Public map and list browsing work on mobile and desktop.
- All three pin types are represented and filterable.
- Authenticated users can create valid pins and attach supported media.
- Backend validates Jimma service-area coordinates.
- Nearby duplicate warnings work.
- Community confirmation and progress feedback are separate.
- Administrative status changes require authorization, a reason and an audit record.
- Dashboard and Frontend use the same Backend.
- Moderators can process flags.
- Heritage entries can be browsed and have credible content/locations.
- Sensitive EXIF metadata is removed.
- RBAC and rate limiting are tested.
- API, frontend and dashboard tests pass.
- Production configuration, backups, monitoring and rollback plan are documented.
- Privacy, moderation and user-support procedures are ready.
- Mentor Meti reviews the release evidence and signs off.

## 13. Risks and mitigations

| Risk                                   | Mitigation                                                                                |
| -------------------------------------- | ----------------------------------------------------------------------------------------- |
| Incorrect Jimma boundary               | Validate a polygon with credible local/official source before enabling strict geofencing. |
| False or malicious reports             | Evidence guidance, flags, rate limits, moderation and transparent status labels.          |
| Votes mistaken for official resolution | Separate community feedback from administrative progress states.                          |
| Duplicate reports                      | Nearby candidate warning, support-existing flow and moderator merge/link action.          |
| Poor cellular connectivity             | Compressed media, thumbnails, pagination, retryable uploads and clear network states.     |
| Sensitive photo metadata               | Server-side EXIF stripping and automated tests.                                           |
| Dashboard privilege escalation         | Backend RBAC on every admin endpoint; audit all privileged actions.                       |
| Low adoption / weak local data         | Conduct user research and seed only validated heritage entries.                           |
| Scope creep                            | Protect P0 MVP scope; defer P2 features.                                                  |

## 14. MVP scope summary

**P0:** map/list discovery, three pin types, auth, pin creation, location validation, photo pipeline, pin details, community confirmation, progress feedback, admin status control, flags/moderation, separate Dashboard, shared Backend, audit logs and essential security.

**P1:** duplicate-support flow, search improvements, notifications, three-language localization, heritage contributions, user/role management and basic analytics.

**P2:** push/email notifications, advanced analytics, offline maps, native apps and external municipal integrations (only if separately approved).
