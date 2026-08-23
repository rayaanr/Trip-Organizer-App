import { getCurrentSession } from "@/lib/current-session";
import { listRootGroupValues } from "@/app/members/actions";
import { listImportTemplates } from "@/app/members/import/actions";
import { ImportWizard } from "@/app/members/import/import-wizard";

export default async function ImportPage() {
  const [session, rootDefinitions, templates] = await Promise.all([
    getCurrentSession(),
    listRootGroupValues(),
    listImportTemplates(),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Import Members</h1>
        <p className="text-sm text-muted-foreground">
          Upload a spreadsheet, map its columns, review, and commit.
        </p>
      </div>
      <ImportWizard rootDefinitions={rootDefinitions} templates={templates} sessionId={session?.id ?? null} />
    </div>
  );
}
