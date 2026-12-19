# EchoMap Jimma — Git Workflow & Collaboration Standard

## 1. Repositories

Maintain three separate repositories:

- `echomap-jimma-backend`
- `echomap-jimma-frontend`
- `echomap-jimma-dashboard`

Each repository has its own `main` branch, issue tracker, CI workflow, environment configuration and release history.

## 2. Ownership

| Repository | Owner | Reviewers |
|---|---|---|
| Backend | Chara Tolosa (Lucky) | Adil or Muaz |
| Frontend | Adil Abde | Chara or Muaz |
| Dashboard | Muaz Tahir | Chara or Adil |

Mentor Meti reviews architecture/milestones but is not a routine code approver unless agreed.

## 3. Branch strategy

Use `main` as the stable branch. Do not commit directly to `main`.

Branch types:
- `feat/` feature
- `fix/` bug fix
- `refactor/` refactoring
- `docs/` documentation
- `test/` tests
- `chore/` tooling/maintenance

Examples:
- `feat/auth-registration`
- `feat/pin-spatial-query`
- `feat/map-marker-clustering`
- `feat/moderation-queue`
- `fix/exif-metadata-leak`
- `docs/openapi-contract`

Start from latest main:

```bash
git switch main
git pull origin main
git switch -c feat/short-description
```

## 4. Commit convention

Use Conventional Commits:

```text
type(scope): short description
```

Examples:

```text
feat(auth): add resident registration endpoint
feat(pins): add spatial viewport filtering
feat(map): render clustered problem markers
feat(dashboard): add moderation queue
fix(media): strip image EXIF metadata before storage
test(rbac): reject resident access to admin endpoints
docs(api): document pin creation contract
chore(ci): add typecheck and test workflow
```

Keep commits small and focused. Avoid vague messages such as `update`, `changes`, `final` or `fix`.

## 5. Pull request workflow

1. Create an issue or select an approved task.
2. Create a branch from current `main`.
3. Implement one focused change.
4. Run formatting, lint, typecheck, tests and build.
5. Commit and push.
6. Open a PR linked to the issue.
7. Request at least one teammate review.
8. Resolve review comments and pass CI.
9. Squash and merge.
10. Delete the merged branch.

## 6. Pull request template

```markdown
## Summary
What changed?

## Requirement
Which PRD/API requirement does this satisfy?

## Implementation
How was it implemented?

## Testing
- [ ] Lint
- [ ] Typecheck
- [ ] Unit/integration tests
- [ ] Build
- [ ] Manual verification (if relevant)

## API / database impact
Does this change endpoints, DTOs, migrations or shared behavior?

## Security / privacy impact
Does this affect auth, RBAC, uploads, user data or moderation?

## Screenshots / evidence
Add relevant evidence.

## Related issue
Closes #<issue-number>
```

## 7. Review rules

- Backend PRs: review by Adil or Muaz; both are consulted on breaking API changes.
- Frontend PRs: review by Chara or Muaz.
- Dashboard PRs: review by Chara or Adil.
- Auth, RBAC, schema, location boundary, media security and API breaking changes require careful peer review and tests.
- Major scope/architecture decisions should be reviewed with Meti.

## 8. API contract coordination

- Backend owns `openapi/openapi.yaml`.
- Any endpoint or DTO change must update OpenAPI in the same PR.
- Chara announces breaking changes before merging.
- Frontend and Dashboard consume the published contract.
- Do not copy backend business rules into client applications.
- Consider generating typed API clients from OpenAPI to reduce drift.

## 9. Environment and secrets

- Commit `.env.example` with placeholder values only.
- Never commit `.env`, `.env.local`, database credentials, auth secrets, storage secrets or access tokens.
- Keep separate secrets for development, staging and production.
- Rotate any secret accidentally exposed in Git history.
- Configure CORS to allow only expected Frontend and Dashboard origins.

Example `.gitignore`:

```gitignore
node_modules/
.env
.env.*
!.env.example
dist/
build/
coverage/
*.log
.DS_Store
```

## 10. CI requirements

Each repository should run applicable checks on pull requests:
- Install dependencies from lockfile.
- Lint.
- Typecheck.
- Unit/integration tests.
- Build.
- Dependency/security checks where practical.

Protect `main`:
- Require PR before merge.
- Require at least one approval.
- Require CI checks to pass.
- Disable force pushes.
- Do not merge unresolved review comments.

## 11. Release tags

Use semantic versioning where practical:
- `v0.x` for development milestones.
- `v1.0.0` for the approved Jimma City pilot MVP.

Tag each repository's release when its deployable artifact is released. Record compatible Backend API version for Frontend and Dashboard.

## 12. Daily collaboration

Each developer:
- Pulls latest main before starting.
- Uses a focused branch.
- Pushes work regularly.
- Updates issue/task status honestly.
- Communicates API, schema, navigation or environment changes early.
- Shares blockers and test evidence.

## 13. Definition of Done

Implementation + tests + peer review + documentation + CI + integration (where applicable) + updated task status = DONE.
