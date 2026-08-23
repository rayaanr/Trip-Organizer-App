import Link from "next/link";
import { getCurrentSession } from "@/lib/current-session";
import { listTasks, listResponsibilityGroupValues } from "@/app/tasks/actions";
import { TaskForm } from "@/app/tasks/task-form";
import { TaskBoard } from "@/app/tasks/task-board";

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter } = await searchParams;
  const session = await getCurrentSession();

  if (!session) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-6">
        <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
        <div className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          Create a session first — tasks are tracked per session.{" "}
          <Link href="/sessions" className="text-primary underline underline-offset-2">
            Go to Sessions
          </Link>
        </div>
      </div>
    );
  }

  const [tasks, responsibilityGroups] = await Promise.all([
    listTasks(session.id),
    listResponsibilityGroupValues(session.id),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
          <p className="text-sm text-muted-foreground">
            {session.name} ({session.year})
          </p>
        </div>
        <TaskForm sessionId={session.id} responsibilityGroups={responsibilityGroups} />
      </div>

      {tasks.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          No tasks yet. Create one to start tracking trip responsibilities.
        </div>
      ) : (
        <TaskBoard tasks={tasks} initialFilter={filter === "overdue" || filter === "unassigned" ? filter : undefined} />
      )}
    </div>
  );
}
