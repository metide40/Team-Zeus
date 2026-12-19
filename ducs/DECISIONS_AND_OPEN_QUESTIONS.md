# EchoMap Jimma — Product Decisions, Assumptions & Open Questions

This document prevents unresolved assumptions from silently becoming implementation requirements.

## 1. Decisions adopted in this consolidated plan

| ID | Decision | Reason |
|---|---|---|
| D-01 | Use three separate repositories: Backend, Frontend and Dashboard. | Clear codebase ownership and independent deployment. |
| D-02 | Frontend and Dashboard use the same Backend API and database. | One source of truth; no duplicate backend. |
| D-03 | Backend enforces all authentication, authorization and business rules. | Client-side role hiding is not security. |
| D-04 | MVP is a mobile-first web/PWA, not native store applications. | Aligns with initial scope. |
| D-05 | Three top-level pin types: Problem, Community Update, Cultural Place. | Aligns with the existing product concept. |
| D-06 | Separate community confirmation/progress feedback from administrative status. | A community vote cannot prove a real-world issue has been fixed. |
| D-07 | Only authorized moderator/admin actions can change administrative progress status. | Accountability and auditability. |
| D-08 | Status changes require a reason and an audit/history record. | Transparent moderation. |
| D-09 | Use PostgreSQL/PostGIS as the proposed geospatial database. | Supports spatial querying and indexes. |
| D-10 | Strip EXIF metadata server-side before public media delivery. | Protect user privacy. |
| D-11 | Backend owns OpenAPI; both clients consume it. | Prevent contract drift. |
| D-12 | No automated municipal ERP/dispatch integration in MVP. | Existing scope excludes it. |

## 2. Decisions requiring team/mentor confirmation

| ID | Question | Proposed default | Owner |
|---|---|---|---|
| Q-01 | What authoritative Jimma City boundary should geofencing use? | Obtain/validate polygon; do not use rough rectangle as final boundary. | Chara + Meti |
| Q-02 | Which neighborhoods/kebeles are included in pilot? | Define from validated pilot boundary and local research. | All |
| Q-03 | Which authentication/session approach? | Secure HTTP-only cookie session or carefully designed access/refresh token flow; decide via ADR. | Chara |
| Q-04 | Is email verification required for pilot? | Decide based on available email delivery and abuse risk. | Chara |
| Q-05 | Is a photo mandatory for every problem report? | Prefer evidence, but decide exception for low connectivity/safety. | All |
| Q-06 | What is the final community confirmation quorum? | Initial proposal: 3 distinct users; make configurable and never treat as official resolution. | Chara + Meti |
| Q-07 | Can report authors edit/delete their pins? | Allow limited edits; preserve audit history and moderate sensitive changes. | All |
| Q-08 | What does moderator vs admin mean operationally? | Moderator handles content; admin manages users/roles/configuration. | Chara + Meti |
| Q-09 | Which map tile provider is suitable? | Evaluate terms, attribution, quotas and reliability before production. | Adil + Chara |
| Q-10 | Is Nominatim suitable for production reverse geocoding? | Review its usage policy; use a compliant provider if necessary. | Chara |
| Q-11 | Which media provider and upload strategy? | Choose after cost, limits, privacy and processing review. | Chara |
| Q-12 | Which languages are included at pilot launch? | Prepare Afaan Oromoo, Amharic and English; validate translation quality. | Adil + all |
| Q-13 | What notifications are P0 vs P1? | In-app notification center P1; push/email later. | All |
| Q-14 | What is retention/deletion policy for accounts, photos and reports? | Define before public pilot. | Chara + Meti |
| Q-15 | What content is prohibited and how are appeals handled? | Publish moderation rules and review procedure. | All |
| Q-16 | Who may contribute heritage facts and what sources are accepted? | Community suggestions require review and attribution where possible. | Adil + Muaz |
| Q-17 | Which hosting/domain providers will be used? | Choose after evaluating cost, access, backups and operational capability. | Chara |

## 3. Product behavior clarifications

### Community confirmation is not official verification

The quorum is only a community signal that multiple distinct users corroborated a report. UI wording must say `Community confirmed`, not `Officially verified`.

### Community resolution feedback is not administrative resolution

`APPEARS_RESOLVED` is a user feedback signal. The public page can show that community members think the issue may be resolved, while the administrative status remains `OPEN` until an authorized reviewer changes it.

### Administrative status source must be visible

A status history entry must identify whether the change came from a platform moderator, administrator or system process. Do not claim municipal confirmation without actual evidence/partnership.

### Duplicate reports should not disappear silently

Show nearby candidate reports before submission. A moderator may link or merge duplicates, retaining audit history and original references.

## 4. Research checklist

- [ ] Interview residents from different Jimma neighborhoods.
- [ ] Interview students and visitors.
- [ ] Speak with relevant community leaders where appropriate.
- [ ] Validate common problem categories and language.
- [ ] Learn how residents currently share reports and updates.
- [ ] Validate expected privacy and moderation safeguards.
- [ ] Verify heritage location names, coordinates and descriptions.
- [ ] Validate boundary geometry and pilot area.
- [ ] Test usability on common mobile devices and constrained connections.

## 5. Change control

When a decision is made:
1. Add the decision to the table with date and owner.
2. Update PRD, architecture or API contract if affected.
3. Create an ADR for significant technical choices.
4. Notify all three developers.
5. Update dependent tasks and acceptance criteria.
