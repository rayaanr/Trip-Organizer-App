# Phase 5 — Payments

> Read `00-OVERVIEW.md` first. Requires Phase 4 complete (needs MemberCharge to
> exist so balances can be derived).

## Goal

Track full payment transaction history per member, and derive/display live balances
against computed charges.

## In scope

- `PaymentTransaction` CRUD (record a payment: member, session, amount, date,
  method, note)
- Balance derivation service: balance per (payer) member = sum of `MemberCharge`
  where `payer_member_id = them` minus sum of their `PaymentTransaction`s
- Payments list/log view + per-member balance summary
- Due-date / overdue indication if you want a due date concept — check with the
  user before adding new fields not in the current schema (the schema has no due-
  date field on charges/payments currently; if needed, add `due_date` to
  `MemberCharge` or a session-level default due date — flag this as a schema
  addition rather than assuming)

## Out of scope (do not build yet)

- Reports (Phase 7) — this phase surfaces balances in-app only
- Dashboard aggregation (Phase 8)

## Schema used this phase

```
PaymentTransaction
 ├─ id, member_id, session_id, amount, date, method, note
```
Reads from `MemberCharge` (Phase 4).

## Backend work

- `app/routers/payments.py`:
  - `POST /payments` — record a transaction
  - `GET /payments?session_id=X&member_id=Y` — filterable transaction list
  - `PATCH /payments/{id}`, `DELETE /payments/{id}` (corrections — keep it simple,
    no complex audit trail needed for a personal-use prototype, but don't silently
    let deletes go unconfirmed in the UI)
- `app/services/balance_service.py`:
  - `get_member_balance(member_id, session_id)` → `{ total_charged, total_paid,
    balance }`, computed from `MemberCharge.payer_member_id` and
    `PaymentTransaction`
  - `GET /members/{id}/balance?session_id=X` endpoint exposing this
  - `GET /sessions/{id}/balances` — all participating members' balances in one call
    (for the Payments list view and later the dashboard)

## Frontend work

- `pages/Payments/`:
  - Session-wide balance table: member, total charged, total paid, balance,
    quick-add-payment action per row
  - Transaction log (filterable by member), add/edit/delete transaction form
  - Tabular-numeral styling for all amount columns per UI direction
  - Status color coding for balance state (e.g. paid-in-full / partial / none paid)
    reusing the same semantic palette used elsewhere (per `00-OVERVIEW.md`)
- Member detail panel: balance summary + transaction history for that member

## Done checklist

- [ ] Can record a payment transaction against a member for a session
- [ ] Balance correctly nets MemberCharge (by payer_member_id) against transactions
- [ ] A sponsor's balance correctly includes charges they're covering for dependents
- [ ] A dependent's balance correctly excludes charges covered by their sponsor
- [ ] Payments list is filterable and shows accurate running balances
- [ ] Edits/deletes to transactions immediately reflect in recalculated balances
