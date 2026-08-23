# Phase 7 — Reports & Export

> Read `00-OVERVIEW.md` first. Requires Phases 2–6 complete — this phase is a thin
> presentation layer over data produced by all prior modules (members, groups,
> sponsorship, charges/balances, tasks). Build last among the functional modules,
> before only the Dashboard (Phase 8).

## Goal

Generate two report types — a personal Member Summary and a per-Group Broadcast —
exportable as both PDF and PNG (image), suitable for printing or sharing directly
in WhatsApp.

## In scope

- `report_service.py` — assembles report data by reusing existing services
  (balance_service, pricing_engine's output, group/task queries). No new business
  logic — purely queries + shaping.
- `render_service.py` — renders a Jinja2 HTML template with the assembled data,
  then produces PDF and PNG from that same HTML via Playwright (one render path for
  both formats, not two separate implementations)
- Two Jinja2 templates:
  - `member_summary.html` — member's due balance (broken down by cost component,
    noting any sponsor-covered components), payment history, group memberships,
    assigned task responsibilities
  - `group_broadcast.html` — a group's member list, their shared responsibility/
    task if any, pickup point/time if relevant, session name/date
- `pages/Reports/ReportsHub.jsx` — pick member or group, pick format (image default,
  PDF secondary per user's earlier preference), preview, download

## Out of scope (do not build yet)

- Dashboard integration/stats about reports sent (Phase 8, optional even then)
- Any WhatsApp API integration — export only; sending is a manual step by the user

## Backend work

- `app/routers/reports.py`:
  - `GET /reports/member-summary/{member_id}?session_id=X&format=png|pdf` — returns
    the rendered file
  - `GET /reports/group-broadcast/{group_value_id}?session_id=X&format=png|pdf`
- `app/services/report_service.py`:
  - `build_member_summary_data(member_id, session_id)` — pulls balance breakdown by
    component (via balance_service + MemberCharge, noting sponsor-covered lines
    distinctly), payment history, group memberships, task assignments
  - `build_group_broadcast_data(group_value_id, session_id)` — pulls member list for
    that group, associated task/responsibility if the group `kind` is
    `RESPONSIBILITY`, session basics
- `app/services/render_service.py`:
  - `render_html(template_name, data) -> html_string`
  - `html_to_pdf(html_string) -> bytes` (Playwright)
  - `html_to_png(html_string) -> bytes` (Playwright screenshot)
- Templates in `app/templates/` — plain, legible, print/share-friendly layout; reuse
  the same visual identity tokens (accent color, type) described in
  `00-OVERVIEW.md` so exported reports feel consistent with the app itself

## Frontend work

- `pages/Reports/ReportsHub.jsx`:
  - Selector: report type (Member / Group) → pick the specific member or group →
    format toggle (Image default / PDF)
  - Preview pane (render the image/PDF inline before download)
  - Download button; filename should be meaningful (e.g.
    `member-summary_janedoe_2026trip.png`)

## Done checklist

- [ ] Member summary report shows accurate balance breakdown, correctly reflecting
      sponsor-covered components (per Phase 3/4 payer resolution)
- [ ] Group broadcast report correctly lists members and any linked responsibility
- [ ] Both PDF and PNG export work from the same underlying template/data
- [ ] Reports are visually legible when actually viewed in a WhatsApp chat (test at
      typical mobile chat-bubble image size, not just full-screen)
- [ ] Preview matches the downloaded file
