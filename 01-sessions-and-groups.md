# Phase 1 — Sessions & Group Library

> Read `00-OVERVIEW.md` first for full context, stack, and cross-cutting rules.
> This phase builds the foundation everything else depends on.

## Goal

Stand up the project skeleton (backend + frontend + DB) and implement:
1. Session management (create/list/edit/switch/close a trip)
2. Group Library admin screen — manage GLOBAL `GroupDefinition`s and their `GroupValue`s

No members, no pricing, no tasks yet. This phase proves out the project scaffolding
and the "current session" pattern used everywhere else.

## In scope

- Repo scaffolding: `/backend` (FastAPI) and `/frontend` (React+Vite), each runnable
  locally
- SQLite DB + SQLAlchemy models for **all** entities in `00-OVERVIEW.md`'s data model
  (create the full schema now via one Alembic migration, even though only Session/
  Group tables are used this phase — avoids painful migrations later)
- Session CRUD (create, list, get, update, close/reopen)
- GLOBAL GroupDefinition CRUD (name, kind, description) + GroupValue CRUD nested
  under a definition
- Frontend: sidebar shell (session switcher + nav, even if most nav items are stubs/
  disabled until later phases), Sessions page, Group Library page

## Out of scope (do not build yet)

- Members, participation, sponsorship, cost components, payments, tasks, reports,
  dashboard — stub nav links only, no functional pages
- SESSION-scoped GroupDefinitions (that's created implicitly later when a session
  needs a one-off group — the CRUD groundwork here should support it via the
  `scope`/`session_id` fields, but no UI for it yet)

## Schema used this phase

```
Session
 ├─ id, name, year, status (PLANNING|ACTIVE|CLOSED)
 ├─ start_date, end_date, location, notes

GroupDefinition
 ├─ id, name, scope (GLOBAL|SESSION)
 ├─ kind (ROOT_STRUCTURAL|TAG|RESPONSIBILITY|BILLING_DIMENSION)
 ├─ session_id (nullable — null for GLOBAL; leave unused this phase)
 ├─ description

GroupValue
 ├─ id, group_definition_id, label, sort_order
```
(Other tables from the full model should exist in the DB via migration, but are unused
until later phases.)

## Backend work

- `app/models/` — SQLAlchemy models for the full schema (see `00-OVERVIEW.md`)
- `app/schemas/` — Pydantic schemas for Session, GroupDefinition, GroupValue
- `app/routers/sessions.py`:
  - `POST /sessions` create
  - `GET /sessions` list
  - `GET /sessions/{id}` get one
  - `PATCH /sessions/{id}` update (incl. status change)
- `app/routers/groups.py`:
  - `POST /group-definitions` (scope defaults to GLOBAL this phase)
  - `GET /group-definitions` (filter by scope, kind)
  - `PATCH /group-definitions/{id}`
  - `DELETE /group-definitions/{id}` (block delete if GroupValues are in use —
    return a clear error instead of a 500)
  - `POST /group-definitions/{id}/values`
  - `PATCH /group-values/{id}`
  - `DELETE /group-values/{id}`
- Alembic: one initial migration creating all tables in the full schema

## Frontend work

- App shell: left sidebar (session switcher dropdown/selector at top, module nav
  below — Dashboard/Members/Groups/Config/Payments/Tasks/Reports; only Sessions and
  Groups are functional this phase, rest are visibly-disabled stubs)
- `pages/Sessions/`: list view (table: name, year, status, dates), create/edit form,
  status change action
- `pages/GroupLibrary/`: list of GroupDefinitions grouped by `kind`, create/edit
  definition, inline add/edit/reorder of GroupValues under each
- Apply UI direction from `00-OVERVIEW.md`: neutral base + one accent color, sidebar
  responsive collapse, tabular numerals not yet relevant (no numbers yet)

## Done checklist

- [ ] Backend runs locally, DB created with full schema via migration
- [ ] Frontend runs locally, talks to backend
- [ ] Can create/list/edit/close a Session
- [ ] Can create a GLOBAL GroupDefinition (e.g. "Age Group") with several GroupValues
      (e.g. "Child", "Teen", "Adult")
- [ ] Sidebar shows session switcher + nav shell, responsive down to mobile width
- [ ] Deleting a GroupDefinition/Value in use is blocked with a clear message, not a
      crash
