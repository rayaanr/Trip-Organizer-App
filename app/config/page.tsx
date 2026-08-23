import Link from "next/link";
import { getCurrentSession } from "@/lib/current-session";
import { listCostComponents, listAssignableGroupDefinitions } from "@/app/config/actions";
import { CostComponentForm } from "@/app/config/cost-component-form";
import { CostComponentCard } from "@/app/config/cost-component-card";
import { RecomputeButton } from "@/app/config/recompute-button";
import { Separator } from "@/components/ui/separator";

export default async function ConfigPage() {
  const session = await getCurrentSession();

  if (!session) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 p-6">
        <h1 className="text-2xl font-semibold tracking-tight">Session Config</h1>
        <div className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          Create a session first — cost components are configured per session.{" "}
          <Link href="/sessions" className="text-primary underline underline-offset-2">
            Go to Sessions
          </Link>
        </div>
      </div>
    );
  }

  const [components, assignableDefinitions] = await Promise.all([
    listCostComponents(session.id),
    listAssignableGroupDefinitions(session.id),
  ]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Session Config</h1>
          <p className="text-sm text-muted-foreground">
            {session.name} ({session.year}) — cost components and pricing
          </p>
        </div>
        <CostComponentForm sessionId={session.id} />
      </div>

      {components.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          No cost components yet. Add one (e.g. Transport, Food, Room).
        </div>
      ) : (
        <div className="grid gap-3">
          {components.map((c) => (
            <CostComponentCard key={c.id} component={c} assignableDefinitions={assignableDefinitions} />
          ))}
        </div>
      )}

      <Separator />

      <RecomputeButton sessionId={session.id} />
    </div>
  );
}
