# Phase 4 — Session Config & Pricing Engine

> Read `00-OVERVIEW.md` first. Requires Phases 1–3 complete. This is the most
> logic-heavy phase — take it slowly, test the pricing engine with real scenarios
> before moving on.

## Goal

The "puzzle piece" cost configuration system: define per-session cost components,
each optionally priced by a matrix of group dimensions, and compute each
participating member's charges — including sponsorship-aware payer resolution.

## In scope

- `CostComponent` CRUD (name, mandatory, applies_per)
- `CostComponentDimension` — attach 0..N `GroupDefinition`s to a component as pricing
  dimensions
- Rate matrix UI/logic: given a component's dimensions, generate the cross-product
  of relevant `GroupValue` combinations and let the user fill in `CostComponentRate`
  + `CostComponentRateKey` amounts (flat rate if 0 dimensions)
- Pricing engine (`pricing_engine.py`): for each participating member in a session,
  for each applicable `CostComponent`, resolve their `GroupValue`(s) for that
  component's dimensions, look up the matching rate, and create/update a
  `MemberCharge` row — including `payer_member_id` resolution using Phase 3's
  sponsorship data
- Recompute trigger: charges regenerate when rates, group assignments, or
  sponsorships change (button to "recalculate," not necessarily fully automatic —
  simpler and safer for a prototype)

## Out of scope (do not build yet)

- Payment transactions / balance display (Phase 5) — MemberCharge exists but isn't
  netted against payments yet
- Reports referencing this data (Phase 7)

## Schema used this phase

```
CostComponent
 ├─ id, session_id, name, mandatory (bool)
 ├─ applies_per (PER_MEMBER|PER_ROOM), notes

CostComponentDimension
 ├─ id, cost_component_id, group_definition_id, order

CostComponentRate
 ├─ id, cost_component_id, amount
CostComponentRateKey
 ├─ id, rate_id, group_value_id

MemberCharge
 ├─ id, member_id, session_id, cost_component_id, amount
 ├─ payer_member_id, computed_at
```
Reads from `GroupDefinition`/`GroupValue`/`MemberGroupAssignment` (Phase 1–2) and
`MemberSponsorship`/`SponsorshipCoverage` (Phase 3).

## Backend work

- `app/routers/costs.py`:
  - `POST /cost-components` (session-scoped)
  - `GET /cost-components?session_id=X`
  - `PATCH /cost-components/{id}`, `DELETE /cost-components/{id}` (warn/block if
    rates or charges already exist — clear message, not silent data loss)
  - `POST /cost-components/{id}/dimensions` — attach a GroupDefinition as a pricing
    dimension (regenerating dimensions should warn if it invalidates existing rates)
  - `GET /cost-components/{id}/rate-grid` — returns the cross-product of dimension
    GroupValues with existing rates filled in (or null where unset), shaped for the
    frontend matrix editor
  - `PUT /cost-components/{id}/rates` — bulk upsert rate grid values
- `app/services/pricing_engine.py`:
  - `compute_charges(session_id)`:
    1. For each `PARTICIPATING` member in the session
    2. For each `CostComponent` in the session
    3. Resolve the member's `GroupValue`(s) for that component's dimensions via
       `MemberGroupAssignment`; if member is missing a required group assignment,
       flag it (don't silently skip or guess — surface as an "unresolved charges"
       list in the response)
    4. Look up the matching `CostComponentRate` by dimension-value combination
    5. Determine `payer_member_id`: default to the member; check active
       `MemberSponsorship` + `SponsorshipCoverage` for this
       (dependent=member, cost_component) pair — if FULL, payer = sponsor; if
       PARTIAL, split into two `MemberCharge` rows (one to member for the
       remainder, one to sponsor for the covered amount) — simplest correct
       approach, avoids a fractional-charge-on-one-row model
    5. Upsert `MemberCharge` rows accordingly
  - `POST /sessions/{id}/recompute-charges` — triggers the above, returns a summary
    (charges computed, unresolved members/components list)

## Frontend work

- `pages/SessionConfig/`: list of `CostComponent` cards (per `00-OVERVIEW.md` UI
  direction — one collapsible card per component)
  - Card header: name, mandatory toggle, applies_per, delete
  - Expanded: dimension picker (select 0..N GroupDefinitions), then the generated
    rate matrix grid (rows/columns from dimension GroupValues, editable amount
    cells; flat single input if 0 dimensions)
  - "Recalculate Charges" action (session-level), showing a result summary
    including any unresolved-charge warnings clearly (which members, which
    components, why — e.g. "missing Age Group assignment")
- Member detail panel (Phase 2): add a read-only "Charges" section showing this
  member's computed `MemberCharge` rows and resolved payer, once charges have been
  computed

## Done checklist

- [ ] Can create a Cost Component with 0, 1, or 2+ dimensions
- [ ] Rate matrix UI correctly generates all combinations and saves amounts
- [ ] Recalculate produces correct MemberCharge rows for all participating members
- [ ] A member missing a required group assignment shows up clearly as unresolved,
      not silently skipped or wrongly priced
- [ ] Sponsorship coverage correctly redirects payer_member_id (FULL) or splits
      the charge (PARTIAL) — verify with a real two-member test case
- [ ] Changing a rate or a member's group assignment and re-running recalculate
      updates charges correctly
