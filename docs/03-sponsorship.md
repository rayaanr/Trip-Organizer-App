# Phase 3 — Sponsorship

> Read `00-OVERVIEW.md` first. Requires Phases 1–2 complete (needs Members +
> Participation to exist). Must be built **before** Phase 4 (pricing engine), since
> the pricing engine needs to resolve sponsorship when computing charges.

## Goal

Let one participating member (sponsor) take financial and/or custodial
responsibility for another participating member (dependent), at the level of
individual cost components — supporting partial sponsorship (e.g. sponsor covers
Room but not Food).

## In scope

- `MemberSponsorship` CRUD — link a dependent + sponsor for a session, with a free-
  text relationship note and a custodial-responsibility flag
- `SponsorshipCoverage` CRUD — per sponsorship, specify which cost components are
  covered (or "all"), and whether FULL or PARTIAL (with amount)
- Basic UI to create/view sponsorships from a member's detail panel
- Sponsor-candidate suggestions when creating a sponsorship: prioritize other
  participating members from the dependent's same root group (using
  `relation_label` from Phase 2 to rank adult-type relations — e.g. "Head of
  Family", "Spouse" — above "Child" — a child shouldn't be suggested as a sponsor)
  ahead of the full member list

## Out of scope (do not build yet)

- Actual charge computation / payer resolution — that's Phase 4's pricing engine.
  This phase only creates and stores the sponsorship *records*; it does not yet
  affect any balance calculation since no `CostComponent`/`MemberCharge` exists yet
- Cost component picker will reference `CostComponent` records that don't exist
  until Phase 4 — build the coverage UI to reference cost components by ID/dropdown,
  but expect it to be empty/unusable in isolation until Phase 4 lands. It's fine to
  build this phase's backend fully and defer final UI wiring of the component picker
  to immediately after Phase 4, if that ordering is easier in practice.

## Schema used this phase

```
MemberSponsorship
 ├─ id, session_id, dependent_member_id, sponsor_member_id
 ├─ relationship_note (free text), covers_custodial (bool), notes

SponsorshipCoverage
 ├─ id, sponsorship_id, cost_component_id (nullable = applies to all components)
 ├─ coverage_type (FULL|PARTIAL), amount (nullable — set only if PARTIAL)
```
References `Member` (Phase 2) and `CostComponent` (Phase 4 — FK can exist now,
just no data to point to yet).

## Backend work

- `app/routers/sponsorships.py`:
  - `POST /sponsorships` — create (session, dependent, sponsor, relationship_note,
    covers_custodial)
  - `GET /sponsorships?session_id=X` — list for a session
  - `GET /sponsorships?member_id=X` — list where member is either dependent or
    sponsor (for showing on their profile)
  - `PATCH /sponsorships/{id}`, `DELETE /sponsorships/{id}`
  - `POST /sponsorships/{id}/coverage` — add a SponsorshipCoverage row
  - `PATCH /sponsorship-coverage/{id}`, `DELETE /sponsorship-coverage/{id}`
- Validation: dependent and sponsor must both be `PARTICIPATING` in the session;
  a member can't sponsor themselves; reject if it would create a cycle (sponsor of A
  is also a dependent of A) — cross-check but don't over-engineer, single-level
  sponsorship is the realistic case

## Frontend work

- On a member's detail panel (from Phase 2's Members page): a "Sponsorship" section
  — if this member is a dependent, show who sponsors them and what's covered; if
  they sponsor others, list dependents + coverage; button to create a new
  sponsorship relationship (pick dependent, then a sponsor-candidate list that
  surfaces same-root-group adult-relation members first, falling back to the full
  participating member list; set relationship note, custodial flag)
- Coverage editor: per sponsorship, add rows — "All components" (FULL) as the quick
  default, or pick specific components with FULL/PARTIAL + amount (component picker
  will be empty until Phase 4 exists — note this plainly in the UI, e.g. disabled
  state with "Configure cost components first" if list is empty, rather than a
  silent blank dropdown)

## Done checklist

- [ ] Can create a sponsorship linking two participating members with a relationship
      note and custodial flag
- [ ] Can add coverage rows (all-components or specific, FULL or PARTIAL+amount)
- [ ] Validation prevents self-sponsorship and non-participating members
- [ ] Sponsorship info displays on both the dependent's and sponsor's member panels
- [ ] Data model is ready for Phase 4's pricing engine to consume (no computation
      happens yet — that's expected)
