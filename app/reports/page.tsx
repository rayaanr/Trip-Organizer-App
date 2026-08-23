import Link from "next/link";
import { getCurrentSession } from "@/lib/current-session";
import { listMembers, listAssignableGroupValues } from "@/app/members/actions";
import { ReportsHub } from "@/app/reports/reports-hub";

export default async function ReportsPage() {
  const session = await getCurrentSession();

  if (!session) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 p-6">
        <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
        <div className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          Create a session first — reports are generated per session.{" "}
          <Link href="/sessions" className="text-primary underline underline-offset-2">
            Go to Sessions
          </Link>
        </div>
      </div>
    );
  }

  const [members, groupDefinitions] = await Promise.all([
    listMembers(session.id),
    listAssignableGroupValues(session.id),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
        <p className="text-sm text-muted-foreground">
          {session.name} ({session.year}) — member summaries and group broadcasts, ready to print or share.
        </p>
      </div>
      <ReportsHub
        sessionId={session.id}
        members={members.map((m) => ({ id: m.id, fullName: m.fullName }))}
        groupDefinitions={groupDefinitions.filter((d) => d.values.length > 0)}
      />
    </div>
  );
}
