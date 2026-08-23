# Tour Planner

A local-first, single-user web app for planning recurring group trips (family/team/department outings). One organizer uses it to track who's participating each year, what groups/roles they belong to, what everyone owes, tasks/responsibilities, and printable/shareable reports.

## Features

- **Sessions** — each trip/event instance (e.g. "Annual Trip 2026"); almost everything is scoped to the current session
- **Members & Groups** — manual member management plus a spreadsheet import wizard (.csv/.xlsx/.xls), and a flexible group/tag system (root/family groups, tags like age group, responsibility teams)
- **Sponsorship** — one member can cover specific cost components for another, fully or partially
- **Session Config & Pricing** — configurable cost components priced by a matrix of group dimensions, with a pricing engine that computes each participating member's charges (sponsorship-aware)
- **Payments** — transaction history and live balance tracking, with overdue flagging against a session payment due date
- **Tasks** — a kanban-style board with checklists, assignees, and comments
- **Reports** — Member Summary and Group Broadcast reports, exportable as PNG or PDF for printing or sharing (e.g. over WhatsApp)
- **Dashboard** — read-only, at-a-glance summary of participation, financials, tasks, and group breakdowns, with links into filtered views of each module

## Tech stack

- **Framework**: Next.js (App Router), TypeScript
- **Database**: SQLite via Prisma ORM
- **UI**: Tailwind CSS + shadcn/ui (built on Base UI)
- **Reports**: HTML templates rendered to PDF/PNG via Playwright

## Getting started

Install dependencies and apply the database migrations:

```bash
npm install
npx prisma migrate deploy
```

Then start the dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) — it redirects to the Dashboard. Create a session under **Sessions** to get started.

## Development

- `npm run dev` — start the dev server (Turbopack)
- `npm run build` — production build (also runs a full TypeScript check)
- `npm run start` — run a production build
- `npm run lint` — ESLint
- `npx prisma migrate dev --name <description>` — create and apply a migration after editing `prisma/schema.prisma`
- `npx prisma generate` — regenerate the Prisma client after schema/generator changes

See `CLAUDE.md` for architecture notes and known gotchas. `docs/00-OVERVIEW.md` through `docs/08-dashboard.md` are the original phase-by-phase planning docs the data model and feature scope were built from.
