# EchoMap Jimma — Project Documentation

**Product:** EchoMap Jimma  
**Release target:** MVP v1.0 — Jimma City pilot, Q1 2027  
**Status:** Planning / pre-implementation  
**Team lead:** Chara Tolosa (Lucky)  
**Mentor:** Meti

EchoMap Jimma is a mobile-first, community-powered mapping platform for residents, students, and visitors. It brings civic problem reporting, local community updates, and historical/cultural discovery together on one map.

## Documentation index

| Document | Purpose |
|---|---|
| [Product Requirements Document](PRD.md) | Product vision, scope, users, requirements, acceptance criteria and success metrics |
| [System Architecture](SYSTEM_ARCHITECTURE.md) | Three-repository architecture, infrastructure, security, data model and integrations |
| [API Contract](API_CONTRACT.md) | Shared backend contract for the Frontend and Dashboard |
| [Team Assignments](TEAM_ASSIGNMENTS.md) | Ownership, boundaries, dependencies and review responsibilities |
| [Implementation Plan](IMPLEMENTATION_PLAN.md) | Phases, prioritized tasks, milestones and Definition of Done |
| [Git Workflow](GIT_WORKFLOW.md) | Repository rules, branches, commits, pull requests and releases |
| [Product Decisions & Open Questions](DECISIONS_AND_OPEN_QUESTIONS.md) | Agreed rules, assumptions and decisions requiring validation |

## Three-repository structure

The project uses three independent repositories:

1. **Backend** — centralized API, database, authentication, authorization, business logic, shared services and integrations.
2. **Frontend** — public/user-facing application for residents and visitors.
3. **Dashboard** — administrative application for moderators and administrators.

Both frontend applications use the same Backend API and the same source-of-truth data. There is no separate Dashboard backend and no direct browser-to-database connection.

```text
echomap-jimma/
├── backend/       # Separate GitHub repository
├── frontend/      # Separate GitHub repository
└── dashboard/     # Separate GitHub repository
```

The diagram above represents three repositories, not one monorepo. Each repository has its own README, environment configuration, CI pipeline, deployment configuration and release history.

## Team

- **Chara Tolosa (Lucky):** Backend lead, architecture, database, auth/RBAC, APIs, infrastructure, security, integration and deployment.
- **Adil Abde:** User-facing Frontend lead.
- **Muaz Tahir:** Admin Dashboard Frontend lead.
- **Meti:** Project mentor; reviews architecture, scope, milestones, risks and release readiness.

## Core product principle

> Empower Jimma City residents to document civic issues, share useful local information, and preserve local heritage through simple, photo-supported, location-aware community collaboration.

## Implementation rule

Agree on API contracts before dependent UI implementation. The Backend owns the OpenAPI specification. Frontend and Dashboard consume that contract; neither duplicates backend business rules or accesses the database directly.

## Status vocabulary

- `NOT_STARTED`
- `IN_PROGRESS`
- `BLOCKED`
- `IN_REVIEW`
- `DONE`

Do not mark work complete without implementation evidence, tests, review and documentation.
