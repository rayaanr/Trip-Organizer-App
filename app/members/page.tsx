import Link from "next/link";
import { getCurrentSession } from "@/lib/current-session";
import { listMembers, listAssignableGroupValues, listRootGroupValues } from "@/app/members/actions";
import { listSponsorshipsForSession, listCostComponentsForSession } from "@/app/sponsorships/actions";
import { MemberForm } from "@/app/members/member-form";
import { MembersTable } from "@/app/members/members-table";
import { Button } from "@/components/ui/button";
import { Upload } from "lucide-react";

export default async function MembersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; group?: string }>;
}) {
  const { status, group } = await searchParams;
  const session = await getCurrentSession();

  if (!session) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 p-6">
        <h1 className="text-2xl font-semibold tracking-tight">Members</h1>
        <div className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          Create a session first — members and their participation are tracked per session.{" "}
          <Link href="/sessions" className="text-primary underline underline-offset-2">
            Go to Sessions
          </Link>
        </div>
      </div>
    );
  }

  const [members, assignableDefinitions, rootDefs, sponsorships, costComponents] = await Promise.all([
    listMembers(session.id),
    listAssignableGroupValues(session.id),
    listRootGroupValues(),
    listSponsorshipsForSession(session.id),
    listCostComponentsForSession(session.id),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Members</h1>
          <p className="text-sm text-muted-foreground">
            {session.name} ({session.year}) — {members.length} total in roster
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" nativeButton={false} render={<Link href="/members/import" />}>
            <Upload className="size-4" />
            Import
          </Button>
          <MemberForm />
        </div>
      </div>

      {members.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          No members yet. Add one manually or import a spreadsheet.
        </div>
      ) : (
        <MembersTable
          members={members}
          sessionId={session.id}
          rootDefs={rootDefs}
          assignableDefinitions={assignableDefinitions}
          sponsorships={sponsorships}
          costComponents={costComponents}
          initialStatusFilter={status}
          initialRootGroupFilter={group}
        />
      )}
    </div>
  );
}
