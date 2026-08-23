import { listGroupDefinitions } from "@/app/groups/actions";
import { GroupDefinitionForm } from "@/app/groups/group-definition-form";
import { GroupDefinitionCard } from "@/app/groups/group-definition-card";
import type { GroupKind } from "@/app/generated/prisma/client";

const KIND_LABELS: Record<GroupKind, string> = {
  ROOT_STRUCTURAL: "Root / Structural",
  TAG: "Tags",
  RESPONSIBILITY: "Responsibility",
  BILLING_DIMENSION: "Billing Dimensions",
};

const KIND_ORDER: GroupKind[] = ["ROOT_STRUCTURAL", "TAG", "RESPONSIBILITY", "BILLING_DIMENSION"];

export default async function GroupLibraryPage() {
  const definitions = await listGroupDefinitions();

  const byKind = KIND_ORDER.map((kind) => ({
    kind,
    definitions: definitions.filter((d) => d.kind === kind),
  })).filter((group) => group.definitions.length > 0);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Group Library</h1>
          <p className="text-sm text-muted-foreground">
            Reusable global groups — root affiliations, tags, and responsibility labels.
          </p>
        </div>
        <GroupDefinitionForm />
      </div>

      {definitions.length === 0 ? (
        <div className="rounded-lg border border-dashed p-12 text-center text-sm text-muted-foreground">
          No groups yet. Create one — e.g. &ldquo;Age Group&rdquo; with values Child/Teen/Adult.
        </div>
      ) : (
        <div className="space-y-8">
          {byKind.map(({ kind, definitions }) => (
            <div key={kind} className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                {KIND_LABELS[kind]}
              </h2>
              <div className="grid gap-4">
                {definitions.map((definition) => (
                  <GroupDefinitionCard key={definition.id} definition={definition} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
