# EchoMap Jimma — Git Workflow & Collaboration Standard

**Project:** EchoMap Jimma  
**Repository:** `https://github.com/<your-org-or-username>/echomap-jimma` *(update with exact repo URL)*  
**Team Leader:** Chara Tolosa  
**Frontend Leads:** Adil Abde & Muaz Tahir  
**Project Mentor:** Meti  
**Version:** 1.0  
**Last updated:** December 1, 2026

---

## 1. Purpose

This document defines how the **EchoMap Jimma** team uses Git and GitHub to collaborate safely and consistently across our frontend (`apps/client`), backend (`apps/server`), and shared contract (`packages/shared`) modules.

Goals:

- Keep the `main` branch stable and deployable at all times.
- Make every change traceable to tasks in `task.md`, `team_assignment.md`, and GitHub Issues.
- Prevent accidental overwrites and conflicting edits between parallel frontend and backend work.
- Make code reviews predictable and efficient across our 3-member team.
- Keep the project easy to maintain, test, and release for the Jimma City pilot.

## 2. Branch Structure

```text
main
├── feat/...
├── fix/...
├── refactor/...
├── docs/...
├── test/...
└── chore/...
```

`main` is the stable integration and release branch.

Rules:

- Do not develop or commit directly on `main`.
- Do not force-push to `main`.
- Do not merge unfinished or broken work.
- Keep `main` in a buildable, usable state.
- Use a separate branch for each meaningful task or change.

## 3. Branch Naming

Use lowercase `kebab-case` with a descriptive scope.

| Branch type | Purpose | EchoMap Jimma Example |
|---|---|---|
| `feat/` | New functionality | `feat/jimma-map-clustering`, `feat/pin-photo-upload`, `feat/verification-engine` |
| `fix/` | Bug fixes | `fix/jimma-bbox-validation`, `fix/mobile-drawer-scroll` |
| `refactor/` | Internal restructuring | `refactor/pin-filter-state` |
| `docs/` | Documentation | `docs/api-contracts`, `docs/setup-guide` |
| `test/` | Tests | `test/exif-stripping`, `test/verification-quorum` |
| `chore/` | Tooling and maintenance | `chore/configure-github-actions` |

Avoid vague branch names such as `work`, `new-branch`, `adil-branch`, or `updates`.

## 4. Branch Ownership

- Normally, one team member owns a task branch:
  - **Chara Tolosa:** Backend APIs, database migrations, media/EXIF pipeline, shared contracts, CI/CD, and deployment branches.
  - **Adil Abde:** Interactive map, marker clustering, category/status filters, feed view, and cultural places UI branches.
  - **Muaz Tahir:** Pin creation wizard, client photo compression, pin detail drawer, verification/resolution UI, and auth/profile branches.
- Other teammates may contribute when the branch owner coordinates the work.
- Avoid multiple people independently editing the same files on separate branches without coordinating first.

## 5. Create a Branch

Always start from the latest `main`:

```bash
git switch main
git pull origin main
git switch -c feat/your-feature
```

## 6. Before Starting Work

```bash
git status
git branch
git switch main
git pull origin main
git switch feat/your-feature
```

Confirm that you are on the right branch and have the latest shared types and contracts before writing code.

## 7. Commit Convention

Use Conventional Commits format:

```text
type(scope): short description
```

EchoMap Jimma examples:

```text
feat(map): add Leaflet marker clustering for Jimma City pins
feat(pin-form): add client-side image compression before upload
feat(verify): enforce 3-vote quorum for OPEN to VERIFIED transition
fix(geo): reject coordinates outside Jimma bounding box
refactor(shared): extract pin category enums to packages/shared
test(media): verify EXIF GPS metadata is stripped on upload
docs(readme): add local setup and environment instructions
chore(ci): configure GitHub Actions lint and test workflow
```

### Commit types

| Type | Meaning |
|---|---|
| `feat` | New functionality |
| `fix` | Bug fix |
| `refactor` | Behavior-preserving restructuring |
| `test` | Adding or updating tests |
| `docs` | Documentation changes |
| `chore` | Tooling, CI/CD, or maintenance |
| `perf` | Performance improvement (e.g., map rendering or image loading) |
| `build` | Build or dependency changes |

Avoid unclear commit messages such as `update`, `changes`, `fix bug`, or `final`.

## 8. Commit Size

Prefer small, focused commits that represent one logical change:

```text
feat(shared): add PinStatus and PinCategory enums
feat(api): implement POST /api/v1/pins endpoint
test(api): add bounding-box and photo validation tests
```

## 9. Task-to-PR Workflow

```text
Task in task.md / GitHub Issue
    ↓
Create feature branch from main
    ↓
Implement change & run local checks (lint, typecheck, tests)
    ↓
Commit using type(scope): description
    ↓
Push branch to GitHub
    ↓
Open Pull Request & assign teammate reviewer
    ↓
Address review feedback & pass CI checks
    ↓
Squash & merge into main
    ↓
Delete merged feature branch
```

## 10. Push Changes

First push:

```bash
git push -u origin feat/your-feature
```

Subsequent pushes on the same branch:

```bash
git push
```

## 11. Pull Request Requirements

### Title

Use the commit convention:

```text
feat(map): implement Jimma category and status filters
```

### Description template

```markdown
## What
What was implemented or changed?

## Why
Which requirement, user story, or task in `task.md` does this address?

## How
Briefly explain the technical implementation.

## Testing
What checks, unit/integration tests, or mobile viewport tests were performed?

## Dependencies
Does this change depend on another PR or shared contract update?

## Risks / Notes
Are there database migrations, new `.env.example` variables, or follow-up items?

## Related task
Closes #[issue-number]
```

## 12. Pull Request Checklist

- [ ] `client`, `server`, and `shared` build with zero TypeScript errors.
- [ ] Relevant unit, integration, or UI tests pass.
- [ ] ESLint and Prettier checks pass.
- [ ] No `.env` secrets, API keys, or credentials are committed.
- [ ] No unrelated or temporary files are included.
- [ ] Changes to `packages/shared` or API endpoints are documented in `system_design_architecture.md`.
- [ ] Error, loading, and slow-network edge cases are handled.
- [ ] The PR description is complete and meets the task's acceptance criteria.

## 13. Review Rules

At least **one other teammate** must review and approve every Pull Request before merging into `main`:

- **Frontend PRs (Adil Abde ↔ Muaz Tahir):** Cross-review each other's UI/UX, responsiveness, and state logic; include **Chara Tolosa** when integrating new backend APIs or `packages/shared` types.
- **Backend / Infra / Shared Contract PRs (Chara Tolosa):** Reviewed by **Adil Abde** or **Muaz Tahir** (especially when API request/response contracts change).
- **Milestone / Architecture Changes:** Shared with Project Mentor **Meti** for guidance and milestone sign-off.

Review for correctness, mobile responsiveness, security (EXIF stripping, auth checks), maintainability, and scope alignment.

## 14. Merge Strategy

Use **Squash and merge** for feature and fix branches so `main` retains a clean, readable history of completed tasks:

```text
main
├── feat(shared): define Jimma geo-bounds and pin contracts (#1)
├── feat(api): implement pin creation and EXIF media pipeline (#2)
├── feat(map): render interactive Jimma map with clustering (#3)
└── feat(pin-form): add mobile pin submission wizard (#4)
```

Do not merge a PR with unresolved review comments or failing GitHub Actions checks.

## 15. Keeping a Feature Branch Updated

Sync with `main` regularly to prevent large merge conflicts:

```bash
git fetch origin
git switch main
git pull origin main
git switch feat/your-feature
git merge main
```

Do not rebase or rewrite history on a branch shared with another teammate without coordinating first.

## 16. Merge Conflicts

When a conflict occurs:

1. Stop and inspect the conflicting files (`git status` and `git diff`).
2. Understand what both changes are intended to do (coordinate with Chara, Adil, or Muaz if needed).
3. Resolve the conflict cleanly without discarding a teammate's work.
4. Run build, lint, and test commands to verify everything still works.
5. Commit the merge resolution and push.

## 17. Commands and Actions to Avoid

Never force-push to `main`:

```bash
git push --force origin main
```

Never commit sensitive credentials or local environment files:

```text
.env
.env.local
DATABASE_URL credentials
JWT_SECRET
Cloud storage API keys / secrets
```

If a secret is accidentally committed, notify **Chara Tolosa** immediately so the credential can be revoked and rotated.

## 18. Environment Variables

Keep local secrets in `.env` (which is gitignored) and maintain `.env.example` in the repository root with placeholder keys only:

```env
PORT=4000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/echomap_jimma
JWT_SECRET=replace-with-strong-local-secret
STORAGE_PROVIDER=cloudinary
STORAGE_CLOUD_NAME=
STORAGE_API_KEY=
STORAGE_API_SECRET=
CLIENT_URL=http://localhost:5173
JIMMA_MIN_LAT=7.6200
JIMMA_MAX_LAT=7.7200
JIMMA_MIN_LNG=36.7800
JIMMA_MAX_LNG=36.8900
VERIFICATION_QUORUM=3
```

## 19. `.gitignore`

Ensure the root `.gitignore` includes:

```gitignore
node_modules/
.env
.env.*
!.env.example
dist/
build/
coverage/
.DS_Store
*.log
uploads/temp/
```

## 20. Issues and Task Tracking

Track all active work using GitHub Issues synchronized with `task.md` and `team_assignment.md`.

A GitHub Issue should include:

- Clear title and goal.
- Context and requirements.
- Acceptance criteria.
- Priority (`P0`–`P3`) and accountable owner (`Chara Tolosa`, `Adil Abde`, or `Muaz Tahir`).
- Dependencies or blockers.

## 21. Task-to-Code Traceability

Connect every issue, branch, commit, and PR:

```text
Issue #12 (Create Pin Wizard)
    ↓
Branch feat/pin-submission-wizard
    ↓
Commits: feat(pin-form): ...
    ↓
PR #18 ("Closes #12")
    ↓
Reviewed by Adil Abde & merged to main
```

## 22. Development Records

Record project decisions, completed tasks, and test evidence accurately in `task.md`, PR descriptions, and Architecture Decision Records (`system_design_architecture.md`). Never fabricate test results, commits, or progress updates.

## 23. Daily Git Routine

At the start of a work session:

```bash
git switch main
git pull origin main
git switch -c feat/your-feature
```

During work:

```bash
git status
git diff
```

Commit and push focused changes:

```bash
git add .
git commit -m "feat(scope): describe the change"
git push -u origin feat/your-feature
```

## 24. End-of-Day Routine

- [ ] Push ready work to your remote branch on GitHub.
- [ ] Make unfinished work identifiable.
- [ ] Use clear commit messages.
- [ ] Update task status in `task.md` (`[-]` in progress, `[x]` completed, `[!]` blocked).
- [ ] Notify teammates (**Chara**, **Adil**, **Muaz**) of any blockers or API/shared-type changes.

## 25. Hotfix Workflow

For an urgent bugs on `main` or staging/production:

```text
Identify urgent issue
    ↓
Create fix/short-description from main
    ↓
Implement minimal, focused fix + test
    ↓
Open expedited PR & get quick peer review
    ↓
Merge to main & verify deployment
```

## 26. Release Tags

Tag verified milestones on `main`:

```bash
git tag v0.1.0
git push origin v0.1.0
```

Planned EchoMap Jimma milestones:

```text
v0.1.0 — Repository foundation, DB schema & shared contracts
v0.2.0 — Core backend APIs & Map/Pin UI components
v0.3.0 — Integrated full-stack prototype with seeded Jimma landmarks
v1.0.0 — EchoMap Jimma Pilot MVP Release (Mentor Meti sign-off)
```

## 27. Recommended GitHub Labels

```text
priority:p0
priority:p1
priority:p2

type:feature
type:bug
type:research
type:documentation
type:security

area:frontend-map
area:frontend-submission
area:backend
area:database
area:shared-contracts
area:testing
area:deployment

status:blocked
status:in-progress
status:needs-review
status:ready

owner:chara
owner:adil
owner:muaz
```

## 28. Shared Files and Interfaces

Coordinate in the team chat before modifying files shared across the team:

```text
README.md
task.md
team_assignment.md
git-workflow.md
system_design_architecture.md
.env.example
packages/shared/*
apps/server/prisma/* (or database migrations)
```

## 29. Shared Type and Contract Strategy

Maintain one single source of truth in `packages/shared`:

```text
packages/shared/
├── types/       # Pin, PinPhoto, Verification, StatusUpdate, User DTOs
├── constants/   # JIMMA_BBOX, VERIFICATION_QUORUM, MAX_PHOTO_SIZE
├── enums/       # PinType, PinCategory, PinStatus, VoteType, UserRole
└── validation/  # Shared Zod schemas for client forms and server endpoints
```

Never duplicate pin categories, status enums, or Jimma coordinate bounds separately inside `client` and `server`.

## 30. API Contract Rule

Before integrating frontend views (Adil & Muaz) with backend endpoints (Chara), verify that the endpoint path, HTTP method, request body, response envelope, status codes, and error codes match `system_design_architecture.md`. Communicate any breaking changes before implementing them.

## 31. High-Impact Change Rule

Changes to authentication, EXIF metadata stripping, database schemas, Jimma coordinate bounds, `packages/shared`, or deployment configurations require:

1. Peer review from at least one teammate.
2. Passing unit and integration tests.
3. Updated documentation (`.env.example`, `system_design_architecture.md`, or `README.md`).

## 32. Definition of Done for Code

A code task is complete only when:

```text
Implementation + Tests + Peer Review + Documentation + Integration + Updated task.md = DONE
```

## 33. Repository Protection

**Chara Tolosa** (Team Leader) configures GitHub branch protection rules on `main`:

- Require a Pull Request before merging.
- Require at least 1 approving review.
- Require GitHub Actions CI checks (lint, typecheck, tests, build) to pass before merge.
- Disable force pushes and branch deletion on `main`.

## 34. Communication Rule

Git is not a substitute for direct communication. Notify **Chara**, **Adil**, and **Muaz** before changing shared types, API endpoints, database schemas, or major UI navigation flows.

## 35. Final Git Principle

> **Make the EchoMap Jimma repository tell the clear, honest story of how our team built a reliable civic and cultural mapping platform for Jimma City.**