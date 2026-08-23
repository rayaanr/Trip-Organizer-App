# Phase 8 — Dashboard

> Read `00-OVERVIEW.md` first. Requires ALL prior phases (1–7) complete — this is
> the final phase, aggregating data from every other module.

## Goal

An at-a-glance analytical summary of the current (or any selected) session,
combining participation, financial, task, and group data into one scannable screen.

## In scope

- `dashboard_service.py` — aggregates data from balance_service, task_service,
  member/participation queries, group queries. No new source-of-truth data — pure
  read/aggregate layer.
- Dashboard zones (per `00-OVERVIEW.md` UI direction — distinct panels, not one
  giant list):
  - **Participation summary**: total members in roster vs. participating this
    session, breakdown by status (participating/not/tentative/waitlisted)
  - **Financial summary**: total charged, total collected, total outstanding,
    count of members with an outstanding balance, count of sponsorships active
  - **Task progress**: completion %, counts by status, overdue count, unassigned
    count
  - **Group breakdown**: participant counts per major group (e.g. per root
    group/family, per age group) — useful for quick capacity/logistics checks
- Session selector affects the whole dashboard (defaults to the most recent
  active/planning session)

## Out of scope

- New data entry — dashboard is read-only, links out to the relevant module page
  for any action (e.g. clicking an outstanding-balance stat navigates to Payments
  filtered accordingly)

## Backend work

- `app/routers/dashboard.py`:
  - `GET /dashboard/{session_id}` — single endpoint returning the full aggregated
    payload for all four zones (avoid N+1 round trips from frontend — one call,
    fully assembled server-side)
- `app/services/dashboard_service.py`:
  - `build_dashboard(session_id)` calling into balance_service, task summary logic
    (reuse Phase 6's `/sessions/{id}/tasks/summary` logic), participation counts,
    group breakdown counts

## Frontend work

- `pages/Dashboard/`:
  - Zone panels as described above, laid out to be scannable without scrolling on
    a typical desktop viewport (per `00-OVERVIEW.md`)
  - Each stat/panel links through to its source module page with relevant filters
    pre-applied (e.g. "12 outstanding" → Payments page filtered to unpaid)
  - Responsive stacking on mobile (panels stack vertically, still scannable)
  - This is the natural home for the session switcher to feel most useful — make
    switching sessions from here update the whole view

## Done checklist

- [ ] Dashboard loads all four zones from one API call, accurate against the
      underlying modules
- [ ] Switching the selected session updates the whole dashboard correctly
- [ ] Each panel's stats link through to the correct filtered view in their source
      module
- [ ] Layout is scannable on desktop without scrolling and stacks cleanly on mobile
- [ ] No data is editable from the dashboard itself — it's a summary/navigation
      surface only
