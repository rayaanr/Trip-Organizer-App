# Tour Planner — Master Overview

> This is the source-of-truth reference for the whole project. Every phase document
> (`01-...md` through `08-...md`) refers back to this file instead of repeating it.
> If you are an AI assistant picking up a phase, **read this file first**, then the
> specific phase file for what to build right now.

## What this app is

A local-first, personal-use web app for planning recurring group trips (family/team/
department outings). One person (the organizer) uses it to manage: who's participating
each year, what groups/roles they belong to, what everyone owes, tasks/responsibilities,
and printable/shareable reports (e.g. for WhatsApp).

Built in **phases**, each independently buildable and testable, so it can be developed
incrementally (including across separate AI tool sessions / free-tier quota resets).

## Tech stack

- **Frontend**: React + Vite (JavaScript, not TypeScript unless you prefer otherwise later)
- **Backend**: FastAPI (Python 3.11+)
- **DB**: SQLite, via SQLAlchemy ORM + Alembic migrations
- **Reports**: Jinja2 (HTML templates) → Playwright (headless render) → PDF + PNG export
- **Import**: pandas (handles .xls/.xlsx/.csv uniformly)
- **Dev run**: both frontend and backend run locally; no auth/cloud in prototype phase

Rationale: clean REST boundary between frontend and backend means later upgrades
(multi-user, auth, cloud sync, mobile app) don't require rebuilding the core.

## Core concepts (read this before building anything)

- **Session**: one trip/event instance (e.g. "Annual Trip 2026"). Almost everything
  is scoped to a session via `session_id`.
- **Member**: a person. Persists forever across all sessions — never deleted just
  because they skip a year. Root/global entity.
- **GroupDefinition / GroupValue**: a flexible tag system used for THREE purposes:
  root/structural affiliation (Family, Team, Department), analysis tags (Age Group,
  Room Type), and responsibility labels (BBQ Team). One mechanism, `kind` field
  distinguishes purpose. Scope is either `GLOBAL` (reusable every year, e.g. "Age
  Group" as a category) or `SESSION` (one-off, e.g. "Cabana Wing A 2026"). Even for
  GLOBAL definitions, which members hold which value is always assigned **per session**
  via `MemberGroupAssignment`.
- **Participation**: explicit per-member, per-session status
  (`MemberSessionParticipation`). A member existing in the roster does NOT imply
  they're part of this year's trip. Never delete a member to represent "not coming
  this year" — set status instead.
- **Sponsorship**: one member (sponsor) can cover specific cost components for
  another participating member (dependent) — fully or partially — plus optionally
  take on custodial responsibility (pickup/room supervision). Modeled per-component,
  not as a single blanket flag, because real sponsorships are partial (e.g. uncle
  covers room, family still pays for food).
- **Cost Component**: a configurable "puzzle piece" line item (Transport, Food, Room,
  Safari, etc.) for a session. Price can depend on zero, one, or multiple group
  dimensions (a rate matrix) — e.g. price varies by Age Group AND Room Type together.
  Components are entirely session-defined; nothing about specific cost types is
  hardcoded, so next year's session can have a totally different set.
- **Task**: a trackable to-do for a session (e.g. "Plan games," "Collect snacks"),
  with its own status, checklist, and assignees — separate from the group/tag system
  even though a task can optionally reference a responsibility group.
- **Relation label**: a lightweight, non-structural label (e.g. "Head of Family",
  "Spouse", "Child") attached to a member's assignment into a `ROOT_STRUCTURAL`
  group — not a member-to-member relationship graph, just a descriptor of their
  position within their root group. Used to drive small conveniences (pickup
  location auto-suggestion, sponsorship candidate suggestions) — see Phase 2.

## Full data model (all entities, all phases)

Each phase doc shows only the subset relevant to that phase, but this is the complete
picture so relationships are clear up front.

```
Session
 ├─ id, name, year, status (PLANNING|ACTIVE|CLOSED)
 ├─ start_date, end_date, location, notes

GroupDefinition
 ├─ id, name, scope (GLOBAL|SESSION)
 ├─ kind (ROOT_STRUCTURAL|TAG|RESPONSIBILITY|BILLING_DIMENSION)
 ├─ session_id (nullable — null when scope=GLOBAL)
 ├─ description

GroupValue
 ├─ id, group_definition_id, label, sort_order

Member
 ├─ id, full_name, nic_no, dob, phone, pickup_location (default), notes

MemberGroupAssignment
 ├─ id, member_id, session_id, group_value_id, assigned_at
 ├─ relation_label (nullable — meaningful when the assigned GroupValue's definition
 │                   kind = ROOT_STRUCTURAL, e.g. "Head of Family", "Spouse", "Child")

MemberSessionParticipation
 ├─ id, member_id, session_id
 ├─ status (PARTICIPATING|NOT_PARTICIPATING|TENTATIVE|WAITLISTED)
 ├─ pickup_location_override, decided_at, notes

MemberSponsorship
 ├─ id, session_id, dependent_member_id, sponsor_member_id
 ├─ relationship_note (free text), covers_custodial (bool), notes

SponsorshipCoverage
 ├─ id, sponsorship_id, cost_component_id (nullable = applies to all components)
 ├─ coverage_type (FULL|PARTIAL), amount (nullable — set only if PARTIAL)

CostComponent
 ├─ id, session_id, name, mandatory (bool)
 ├─ applies_per (PER_MEMBER|PER_ROOM), notes

CostComponentDimension
 ├─ id, cost_component_id, group_definition_id, order

CostComponentRate
 ├─ id, cost_component_id, amount
CostComponentRateKey        (one row per dimension-value in a rate's combination)
 ├─ id, rate_id, group_value_id

MemberCharge
 ├─ id, member_id, session_id, cost_component_id, amount
 ├─ payer_member_id, computed_at

PaymentTransaction
 ├─ id, member_id, session_id, amount, date, method, note

Task
 ├─ id, session_id, title, description
 ├─ status (NOT_STARTED|IN_PROGRESS|DONE|BLOCKED)
 ├─ priority, due_date, category, created_at, updated_at, completed_at
TaskAssignee
 ├─ id, task_id, member_id
TaskChecklistItem
 ├─ id, task_id, label, is_done, sort_order
TaskComment
 ├─ id, task_id, note, created_at

ImportTemplate
 ├─ id, name, column_mapping (json), created_at
```

## Cross-cutting computed rules (apply in every relevant phase)

1. **Balance** for a member = `sum(MemberCharge where payer_member_id = member)` −
   `sum(PaymentTransaction where member_id = member)`. Never store balance as a
   manually-editable field — always derive it.
2. **payer_member_id resolution**: defaults to the charge's own member. Overridden to
   the sponsor when an active `MemberSponsorship` + matching `SponsorshipCoverage`
   exists for that `(dependent, cost_component)` pair in the session. If `PARTIAL`,
   split the charge amount between dependent and sponsor.
3. Only members with `MemberSessionParticipation.status = PARTICIPATING` get
   `MemberCharge` rows computed for a session. Filter by this status everywhere
   (group assignment UI, pricing, tasks, dashboard) by default, with an option to
   view everyone.
4. A `Member` is **never deleted** by normal app flows. "Removing" someone from a
   trip means setting participation status to `NOT_PARTICIPATING`.

## UI direction (applies to every phase's frontend work)

- **Layout**: persistent left sidebar — session switcher at top, module nav below
  (Dashboard, Members, Groups, Config, Payments, Tasks, Reports). Every screen is
  scoped to the "current session" shown as ambient context (a header badge), never
  asked for mid-flow. Sidebar collapses to bottom nav/hamburger on mobile.
- **Density**: this is an operations tool, not a marketing page — prioritize
  scan-speed. Table-first for data screens (Members, Payments, Charges); avoid
  oversized decorative cards on desktop.
- **Grouping for efficiency**:
  - Members: persistent filter chips (participation status, root group, tags) +
    bulk row-select actions (bulk status change, bulk group assign)
  - Session Config: one collapsible card per Cost Component; matrix editor appears
    inline when expanded
  - Tasks: kanban-by-status view by default, togglable to group-by-assignee or
    group-by-category
  - Dashboard: distinct zone panels (Participation / Financial / Tasks / Groups),
    scannable without scrolling on a typical desktop viewport
- **Visual identity**: calm neutral base (slate/graphite), one warm accent color
  (muted amber/trail-orange) used sparingly for primary actions and highlights only.
  Tabular-numeral font treatment for all monetary/numeric columns so figures align.
  One consistent status-color system reused everywhere the same kind of state
  appears (participation, task status, payment status) — don't invent a new palette
  per module.
- **Baseline bar**: responsive down to mobile widths, visible keyboard focus states,
  respects `prefers-reduced-motion`.

## Build phases (index)

| Phase | File | Builds |
|---|---|---|
| 1 | `01-sessions-and-groups.md` | Sessions CRUD, Group Library (global GroupDefinitions) |
| 2 | `02-members.md` | Member CRUD, manual add, participation status, import wizard |
| 3 | `03-sponsorship.md` | Sponsorship + coverage records, linked to members/sessions |
| 4 | `04-session-config-and-pricing.md` | Cost Components, rate matrix UI, pricing engine |
| 5 | `05-payments.md` | Payment transactions, derived balances |
| 6 | `06-tasks.md` | Task board, task detail, checklists, assignees |
| 7 | `07-reports.md` | Member summary + group broadcast reports, PDF/PNG export |
| 8 | `08-dashboard.md` | Aggregated analytics dashboard (built last — depends on all above) |

Each phase file is self-contained: goal, explicit in/out scope, relevant schema
excerpt, backend work, frontend work, and a done-checklist. Build them in order —
each depends on tables/endpoints from the ones before it.

## Deferred to v1.1 / v2 (explicitly out of scope for this build)

- Nothing yet — log items here as they come up during use, rather than expanding
  scope mid-phase.
