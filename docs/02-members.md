# Phase 2 — Members

> Read `00-OVERVIEW.md` first. Requires Phase 1 (Sessions + Group Library) complete.

## Goal

Full member management: manual add/edit, per-session participation status, group
assignment (root + tag groups), and bulk import from spreadsheet.

## In scope

- Member CRUD (manual add is the primary path — always available, never overshadowed
  by import)
- Member Import wizard: upload .xls/.xlsx/.csv → column-mapping UI → validation/
  dedup review → commit. Creates `Member` records + root `GroupDefinition`
  assignment only (no session-group assignment via import — see below)
- Save/reuse column-mapping as an `ImportTemplate`
- Per-session `MemberSessionParticipation` status management (participating/not/
  tentative/waitlisted), settable per individual member (never forced to bulk by
  family)
- `MemberGroupAssignment` — assign a member to any GroupValue (root or tag) for the
  current session, including SESSION-scoped ad-hoc groups created inline
- `relation_label` on root-group assignments (e.g. "Head of Family", "Spouse",
  "Child") — a lightweight descriptor, not a full relationship graph (see
  `00-OVERVIEW.md`). Only shown/editable when the assigned group's `kind` is
  `ROOT_STRUCTURAL`.
- Pickup-location auto-suggestion: when adding/editing a member assigned to a root
  group that already has other members with a pickup location set, suggest that
  location as a default (don't force it — editable/dismissible suggestion)

## Out of scope (do not build yet)

- Sponsorship (Phase 3) — do not add sponsor fields to Member yet
- Any cost/payment fields or calculations (Phase 4/5)
- Task assignment (Phase 6)
- Bulk group-assignment via spreadsheet — explicitly rejected; group assignment
  after import is manual UI only

## Schema used this phase

```
Member
 ├─ id, full_name, nic_no, dob, phone, pickup_location (default), notes

MemberGroupAssignment
 ├─ id, member_id, session_id, group_value_id, assigned_at

MemberSessionParticipation
 ├─ id, member_id, session_id
 ├─ status (PARTICIPATING|NOT_PARTICIPATING|TENTATIVE|WAITLISTED)
 ├─ pickup_location_override, decided_at, notes

ImportTemplate
 ├─ id, name, column_mapping (json), created_at
```
Plus `GroupDefinition`/`GroupValue` from Phase 1 (members get assigned to these).

## Backend work

- `app/routers/members.py`:
  - `POST /members`, `GET /members`, `GET /members/{id}`, `PATCH /members/{id}`
  - `GET /members?session_id=X&status=PARTICIPATING&group_value_id=Y` — filterable
    list (status filter, group filter, root-group filter)
  - `POST /members/{id}/participation` — set/update status for a session
  - `POST /members/{id}/groups` — assign to a GroupValue for a session
  - `DELETE /members/{id}/groups/{assignment_id}` — remove assignment
- `app/routers/imports.py`:
  - `POST /imports/preview` — accept file, return parsed headers + first N rows +
    auto-suggested column mapping
  - `POST /imports/validate` — given confirmed mapping, return validation results
    (duplicates by NIC/name+DOB, missing required fields, bad date formats) without
    committing
  - `POST /imports/commit` — create Member records from validated + mapped data
  - `GET/POST /import-templates` — save/list/reuse mappings
- `app/services/import_service.py` — pandas-based parsing (handle .xls/.xlsx/.csv
  uniformly), fuzzy column-name matching for auto-suggestion, dedup logic
- Note: member "deletion" from the API should be soft/blocked in normal flows per
  the cross-cutting rule in `00-OVERVIEW.md` — only participation status changes;
  don't expose a hard delete in the UI (a hard-delete endpoint can exist for
  correcting genuine data-entry mistakes, but isn't the "remove from trip" action)

## Frontend work

- `pages/Members/`:
  - List view: table, tabular columns, persistent filter chip bar (participation
    status, root group, session tags) per UI direction in `00-OVERVIEW.md`
  - Row multi-select → bulk action bar (bulk participation status change, bulk group
    assign)
  - Add/Edit member form (manual path — a clearly primary "Add Member" button)
  - Per-member panel/drawer: participation status toggle, group assignments (add/
    remove chips, with a `relation_label` input shown when the chip is a
    ROOT_STRUCTURAL group), pickup override (pre-filled with a suggestion pulled
    from other members in the same root group, if any is set)
- `pages/Members/ImportWizard/`: multi-step — Upload → Map Columns (with auto-
  suggestion + manual override, save-as-template option) → Review (validation
  results, duplicates flagged) → Commit → Result summary

## Done checklist

- [ ] Can manually add/edit a member with all personal fields
- [ ] Can import a spreadsheet, map columns, see validation issues, and commit —
      creates members correctly, root group assigned
- [ ] Can reuse a saved import template on a second file
- [ ] Can set an individual member's participation status for a session without
      affecting their family/root group
- [ ] Can assign a member to session-relevant GroupValues (existing global defs or
      new session-scoped ones)
- [ ] Members list filters by status/group correctly; bulk actions work on selection
- [ ] No member is ever hard-deleted through normal "remove from trip" UI actions
- [ ] `relation_label` can be set on a root-group assignment and displays clearly
      next to the member's root group (e.g. "Silva Family — Head of Family")
- [ ] Adding a member to a root group that already has members with a pickup
      location set shows a suggested default (editable, not forced)
