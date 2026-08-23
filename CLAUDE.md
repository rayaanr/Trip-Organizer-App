# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## What this is

Tour Planner — a local-first, single-user web app for organizing recurring group trips. One organizer tracks members, participation, group tags (family/team/age-group/etc.), sponsorships (who covers whose costs), per-session cost components with a pricing engine, payments/balances, tasks, and printable/shareable PDF/PNG reports. Everything is scoped to a `Session` (one trip/event instance).

`docs/00-OVERVIEW.md` through `docs/08-dashboard.md` are the **original** phase-by-phase planning docs. They describe an early FastAPI + React/Vite split-stack plan that was abandoned in favor of an all-Next.js build (see the migration decision below) — the data model and phase scope they describe still match what was built, but ignore any FastAPI/SQLAlchemy/pandas/Jinja2 implementation details in them.

## Commands

- `npm run dev` — start the dev server (Turbopack)
- `npm run build` — production build (also runs the full TypeScript check)
- `npm run start` — run a production build
- `npm run lint` — ESLint
- `npx tsc --noEmit` — type-check only, faster than a full build
- `npx prisma migrate dev --name <description>` — create and apply a migration after editing `prisma/schema.prisma`
- `npx prisma migrate deploy` — apply pending migrations to `dev.db` without prompting (use this to set up/reset a local db)
- `npx prisma generate` — regenerate the Prisma client after schema or generator changes

There is no test suite/runner configured in this repo.

## Architecture

**Stack**: Next.js 16 (App Router, TypeScript), Prisma 7 + SQLite, shadcn/ui built on Base UI (`@base-ui/react` — **not** Radix), Tailwind v4, Playwright (report rendering).

**Server Actions are the mutation layer** for every feature except report downloads. Report downloads (`app/api/reports/.../route.ts`) are plain Route Handlers because they stream back binary PDF/PNG with `Content-Type`/`Content-Disposition` headers, which Server Actions can't do.

**Prisma client is generated to a non-default path**: `app/generated/prisma` (see `generator client` in `prisma/schema.prisma`), so it's always imported as `@/app/generated/prisma/client`, not `@prisma/client`. The singleton lives in `lib/prisma.ts`.

**Prisma 7 requires a driver adapter** — there's no more direct SQLite connection string. `lib/prisma.ts` wires up `@prisma/adapter-better-sqlite3`. `better-sqlite3`, the adapter, and `playwright` are all native/binary packages and must stay in `serverExternalPackages` in `next.config.ts` or the build tries to bundle them.

**The full data model was created in one migration up front** (see the comment at the top of `prisma/schema.prisma`), covering every entity from the original phase plan even before the corresponding feature was built, specifically to avoid painful incremental migrations later. Two fields were added afterward once real gaps showed up: `Task.responsibilityGroupValueId` (a real FK linking a task to a responsibility group, used by group-broadcast reports) and `Session.paymentDueDate` (drives the "Overdue" balance status).

**"Current session" pattern**: `lib/current-session.ts` reads/writes a cookie for the active `Session`; `getCurrentSession()` falls back to the most recently created PLANNING/ACTIVE session if no cookie is set. Nearly every query in the app is scoped by `sessionId`.

**Feature folders under `app/`**: `sessions`, `groups`, `members` (+ `members/import` for the spreadsheet wizard, and a `sponsorship-section.tsx` embedded in the member detail panel), `sponsorships`, `config` (cost components + the pricing engine UI), `payments`, `tasks` (+ `tasks/[id]` detail page), `reports`, `dashboard`. Each owns an `actions.ts` with its Server Actions.

**Shared business logic that isn't a Server Action lives in `lib/`**:
- `lib/pricing-engine.ts` — computes every participating member's `MemberCharge` rows for a session. Recompute is an explicit, manual action that **wipes and regenerates all charges for the session** rather than doing an incremental upsert — intentional, not a bug (see the phase docs' "simpler and safer for a prototype" note).
- `lib/balance.ts` — balance derivation. Balances are always summed by `MemberCharge.payerMemberId`, not `memberId` — sponsorship PARTIAL coverage splits one component charge into two `MemberCharge` rows (remainder to the dependent, covered amount to the sponsor), so payer ≠ member on some rows by design.
- `lib/dashboard.ts` — read-only aggregation across participation/financial/task/group data for the Dashboard.
- `lib/reports/` — report data builders (pure queries), plain template-literal HTML templates (no JSX/Jinja templating), and `render.ts` (one shared HTML → Playwright → PDF-or-PNG path).

**Import wizard** (`app/members/import/`) supports `.csv` (papaparse), `.xlsx` (exceljs), and `.xls` (the `xlsx`/SheetJS package). The `xlsx` dependency is installed from SheetJS's own CDN tarball, pinned to a specific version, **not** the npm registry — the registry release is stuck on an old version with unpatched prototype-pollution/ReDoS advisories that SheetJS only ever fixed in CDN releases (see the `xlsx` entry in `package.json`).

**shadcn `Select` gotcha**: Base UI's `SelectValue` only resolves a display label from a `SelectItem` that has actually mounted (i.e., after the dropdown has been opened once). Any `Select` given a non-empty initial value before the user opens it will render the raw value instead of its label unless you pass an explicit label-resolving render function as `SelectValue`'s children — e.g. `<SelectValue>{(v) => lookupLabel(v)}</SelectValue>`. Grep for this pattern (`members-table.tsx`, `sponsorship-section.tsx`, etc.) before adding a new `Select` with a preset value.

**shadcn `Button`-as-link gotcha**: Base UI's `Button` expects to render a native `<button>` by default. When rendering it as a `next/link` via the `render` prop (`<Button render={<Link href="..." />}>`), also pass `nativeButton={false}` or it throws an accessibility warning in dev.
