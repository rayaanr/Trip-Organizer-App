import Link from "next/link";
import { getCurrentSession } from "@/lib/current-session";
import { buildDashboard } from "@/lib/dashboard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ParticipationStatus, TaskStatus } from "@/app/generated/prisma/client";

const PARTICIPATION_LABELS: Record<ParticipationStatus, string> = {
  PARTICIPATING: "Participating",
  NOT_PARTICIPATING: "Not participating",
  TENTATIVE: "Tentative",
  WAITLISTED: "Waitlisted",
};

const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  NOT_STARTED: "Not started",
  IN_PROGRESS: "In progress",
  DONE: "Done",
  BLOCKED: "Blocked",
};

function StatLink({ href, value, label, tone }: { href: string; value: number | string; label: string; tone?: "warn" }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-accent"
    >
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("font-medium tabular-nums", tone === "warn" && Number(value) > 0 && "text-red-600 dark:text-red-400")}>
        {value}
      </span>
    </Link>
  );
}

export default async function DashboardPage() {
  const session = await getCurrentSession();

  if (!session) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 p-6">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <div className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          Create a session first.{" "}
          <Link href="/sessions" className="text-primary underline underline-offset-2">
            Go to Sessions
          </Link>
        </div>
      </div>
    );
  }

  const data = await buildDashboard(session.id);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          {session.name} ({session.year}) — read-only summary, click a stat to jump to its module
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Participation</CardTitle>
          </CardHeader>
          <CardContent className="space-y-0.5">
            <StatLink href="/members" value={data.participation.totalInRoster} label="Total in roster" />
            {(Object.keys(data.participation.byStatus) as ParticipationStatus[]).map((status) => (
              <StatLink
                key={status}
                href={`/members?status=${status}`}
                value={data.participation.byStatus[status]}
                label={PARTICIPATION_LABELS[status]}
              />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Financial</CardTitle>
          </CardHeader>
          <CardContent className="space-y-0.5">
            <StatLink href="/payments" value={data.financial.totalCharged.toFixed(2)} label="Total charged" />
            <StatLink href="/payments" value={data.financial.totalCollected.toFixed(2)} label="Total collected" />
            <StatLink href="/payments" value={data.financial.totalOutstanding.toFixed(2)} label="Total outstanding" />
            <StatLink
              href="/payments?filter=outstanding"
              value={data.financial.outstandingCount}
              label="Members with outstanding balance"
              tone="warn"
            />
            {data.financial.paymentDueDate && (
              <StatLink
                href="/payments?filter=outstanding"
                value={data.financial.overdueBalanceCount}
                label={`Overdue (past ${data.financial.paymentDueDate.toLocaleDateString(undefined, { month: "short", day: "numeric" })})`}
                tone="warn"
              />
            )}
            <StatLink href="/members" value={data.financial.activeSponsorshipCount} label="Active sponsorships" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tasks</CardTitle>
          </CardHeader>
          <CardContent className="space-y-0.5">
            <StatLink href="/tasks" value={`${data.tasks.completion}%`} label="Completion" />
            <StatLink href="/tasks" value={`${data.tasks.done}/${data.tasks.total}`} label="Done" />
            {(Object.keys(data.tasks.byStatus) as TaskStatus[]).map((status) => (
              <StatLink key={status} href="/tasks" value={data.tasks.byStatus[status]} label={TASK_STATUS_LABELS[status]} />
            ))}
            <StatLink href="/tasks?filter=overdue" value={data.tasks.overdueCount} label="Overdue" tone="warn" />
            <StatLink href="/tasks?filter=unassigned" value={data.tasks.unassignedCount} label="Unassigned" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Group Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-0.5">
            {data.groups.length === 0 ? (
              <p className="px-2 py-1.5 text-sm text-muted-foreground">No group assignments yet.</p>
            ) : (
              data.groups.map((g) => (
                <StatLink
                  key={g.valueId}
                  href={`/members?group=${g.valueId}`}
                  value={g.count}
                  label={`${g.definitionName}: ${g.valueLabel}`}
                />
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
