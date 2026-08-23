import { listSessions } from "@/app/sessions/actions";
import { SessionForm } from "@/app/sessions/session-form";
import { StatusSelect } from "@/app/sessions/status-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function formatDate(d: Date | null) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export default async function SessionsPage() {
  const sessions = await listSessions();

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Sessions</h1>
          <p className="text-sm text-muted-foreground">Trips/events you&apos;re organizing, past and upcoming.</p>
        </div>
        <SessionForm />
      </div>

      {sessions.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          No sessions yet. Create your first one to get started.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Year</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sessions.map((session) => (
                <TableRow key={session.id}>
                  <TableCell className="font-medium">{session.name}</TableCell>
                  <TableCell className="tabular-nums">{session.year}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(session.startDate)} – {formatDate(session.endDate)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{session.location ?? "—"}</TableCell>
                  <TableCell>
                    <StatusSelect sessionId={session.id} status={session.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <SessionForm session={session} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
