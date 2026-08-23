"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addCoverage, createSponsorship, deleteCoverage, deleteSponsorship } from "@/app/sponsorships/actions";
import { Plus, Trash2 } from "lucide-react";
import type {
  CostComponent,
  CoverageType,
  GroupDefinition,
  GroupValue,
  Member,
  MemberGroupAssignment,
  MemberSessionParticipation,
  MemberSponsorship,
  SponsorshipCoverage,
} from "@/app/generated/prisma/client";

type MemberWithRelations = Member & {
  participations: MemberSessionParticipation[];
  groupAssignments: (MemberGroupAssignment & { groupValue: GroupValue & { groupDefinition: GroupDefinition } })[];
};

type SponsorshipWithRelations = MemberSponsorship & {
  dependent: Member;
  sponsor: Member;
  coverage: (SponsorshipCoverage & { costComponent: CostComponent | null })[];
};

function rankCandidates(dependentId: string, allMembers: MemberWithRelations[]) {
  const dependent = allMembers.find((m) => m.id === dependentId);
  const rootAssignment = dependent?.groupAssignments.find(
    (a) => a.groupValue.groupDefinition.kind === "ROOT_STRUCTURAL",
  );
  const participating = allMembers.filter(
    (m) => m.id !== dependentId && m.participations[0]?.status === "PARTICIPATING",
  );

  if (!rootAssignment) return participating;

  const sameRootAdult: MemberWithRelations[] = [];
  const sameRootOther: MemberWithRelations[] = [];
  const rest: MemberWithRelations[] = [];

  for (const m of participating) {
    const assignment = m.groupAssignments.find((a) => a.groupValueId === rootAssignment.groupValueId);
    if (assignment) {
      const label = assignment.relationLabel?.toLowerCase() ?? "";
      if (label.includes("child") || label.includes("kid")) sameRootOther.push(m);
      else sameRootAdult.push(m);
    } else {
      rest.push(m);
    }
  }
  return [...sameRootAdult, ...sameRootOther, ...rest];
}

export function SponsorshipSection({
  member,
  sessionId,
  allMembers,
  sponsorships,
  costComponents,
}: {
  member: MemberWithRelations;
  sessionId: string;
  allMembers: MemberWithRelations[];
  sponsorships: SponsorshipWithRelations[];
  costComponents: CostComponent[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showForm, setShowForm] = useState(false);
  const [dependentId, setDependentId] = useState(member.id);
  const [sponsorId, setSponsorId] = useState("");
  const [relationshipNote, setRelationshipNote] = useState("");
  const [coversCustodial, setCoversCustodial] = useState(false);

  const asDependent = sponsorships.filter((s) => s.dependentMemberId === member.id);
  const asSponsor = sponsorships.filter((s) => s.sponsorMemberId === member.id);

  const candidates = useMemo(() => rankCandidates(dependentId, allMembers), [dependentId, allMembers]);
  const dependentOptions = allMembers.filter((m) => m.participations[0]?.status === "PARTICIPATING");

  function refresh() {
    router.refresh();
  }

  function handleCreate() {
    if (!sponsorId) return;
    startTransition(async () => {
      const result = await createSponsorship({
        sessionId,
        dependentMemberId: dependentId,
        sponsorMemberId: sponsorId,
        relationshipNote: relationshipNote || undefined,
        coversCustodial,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Sponsorship created.");
      setShowForm(false);
      setSponsorId("");
      setRelationshipNote("");
      setCoversCustodial(false);
      refresh();
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      await deleteSponsorship(id);
      refresh();
    });
  }

  return (
    <div className="space-y-3">
      <Label>Sponsorship</Label>

      {asDependent.length === 0 && asSponsor.length === 0 && (
        <p className="text-sm text-muted-foreground">No sponsorship relationships yet.</p>
      )}

      {asDependent.map((s) => (
        <SponsorshipCard
          key={s.id}
          sponsorship={s}
          title={`Sponsored by ${s.sponsor.fullName}`}
          costComponents={costComponents}
          onDelete={() => handleDelete(s.id)}
          onRefresh={refresh}
        />
      ))}
      {asSponsor.map((s) => (
        <SponsorshipCard
          key={s.id}
          sponsorship={s}
          title={`Sponsors ${s.dependent.fullName}`}
          costComponents={costComponents}
          onDelete={() => handleDelete(s.id)}
          onRefresh={refresh}
        />
      ))}

      {!showForm ? (
        <Button size="sm" variant="outline" onClick={() => setShowForm(true)}>
          <Plus className="size-4" />
          New sponsorship
        </Button>
      ) : (
        <div className="space-y-2 rounded-md border p-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Dependent</Label>
            <Select
              value={dependentId}
              onValueChange={(v) => {
                setDependentId(v ?? member.id);
                setSponsorId("");
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue>
                  {(v: string) => dependentOptions.find((m) => m.id === v)?.fullName ?? v}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {dependentOptions.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Sponsor</Label>
            <Select value={sponsorId} onValueChange={(v) => setSponsorId(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a sponsor..." />
              </SelectTrigger>
              <SelectContent>
                {candidates.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Input
            placeholder="Relationship note (optional)"
            value={relationshipNote}
            onChange={(e) => setRelationshipNote(e.target.value)}
          />
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={coversCustodial} onCheckedChange={(c) => setCoversCustodial(!!c)} />
            Sponsor also takes custodial responsibility
          </label>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setShowForm(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleCreate} disabled={!sponsorId || isPending}>
              Create sponsorship
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function SponsorshipCard({
  sponsorship,
  title,
  costComponents,
  onDelete,
  onRefresh,
}: {
  sponsorship: SponsorshipWithRelations;
  title: string;
  costComponents: CostComponent[];
  onDelete: () => void;
  onRefresh: () => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [componentId, setComponentId] = useState<string>("__all__");
  const [coverageType, setCoverageType] = useState<CoverageType>("FULL");
  const [amount, setAmount] = useState("");

  function handleAddCoverage() {
    startTransition(async () => {
      await addCoverage({
        sponsorshipId: sponsorship.id,
        costComponentId: componentId === "__all__" ? null : componentId,
        coverageType,
        amount: coverageType === "PARTIAL" ? Number(amount) : undefined,
      });
      setComponentId("__all__");
      setCoverageType("FULL");
      setAmount("");
      onRefresh();
    });
  }

  function handleDeleteCoverage(id: string) {
    startTransition(async () => {
      await deleteCoverage(id);
      onRefresh();
    });
  }

  return (
    <div className="space-y-2 rounded-md border p-3">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">{title}</p>
          {sponsorship.relationshipNote && (
            <p className="text-xs text-muted-foreground">{sponsorship.relationshipNote}</p>
          )}
          {sponsorship.coversCustodial && (
            <Badge variant="secondary" className="mt-1 font-normal">
              Custodial
            </Badge>
          )}
        </div>
        <Button size="icon" variant="ghost" className="size-8" onClick={onDelete} disabled={isPending}>
          <Trash2 className="size-4" />
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {sponsorship.coverage.length === 0 && (
          <p className="text-xs text-muted-foreground">No coverage configured yet.</p>
        )}
        {sponsorship.coverage.map((c) => (
          <Badge key={c.id} variant="secondary" className="gap-1.5 py-1 pl-2.5 pr-1 font-normal">
            {c.costComponent?.name ?? "All components"} — {c.coverageType}
            {c.coverageType === "PARTIAL" && c.amount != null && ` (${c.amount})`}
            <button
              type="button"
              onClick={() => handleDeleteCoverage(c.id)}
              className="rounded-full p-0.5 hover:bg-background/60"
            >
              <Trash2 className="size-3" />
            </button>
          </Badge>
        ))}
      </div>

      {costComponents.length === 0 ? (
        <p className="text-xs text-muted-foreground">Configure cost components first (Session Config).</p>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          <Select value={componentId} onValueChange={(v) => setComponentId(v ?? "__all__")}>
            <SelectTrigger size="sm" className="w-[140px]">
              <SelectValue>
                {(v: string) => (v === "__all__" ? "All components" : costComponents.find((c) => c.id === v)?.name ?? v)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All components</SelectItem>
              {costComponents.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={coverageType} onValueChange={(v) => setCoverageType((v as CoverageType) ?? "FULL")}>
            <SelectTrigger size="sm" className="w-[100px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="FULL">FULL</SelectItem>
              <SelectItem value="PARTIAL">PARTIAL</SelectItem>
            </SelectContent>
          </Select>
          {coverageType === "PARTIAL" && (
            <Input
              type="number"
              placeholder="Amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="h-7 w-24"
            />
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={handleAddCoverage}
            disabled={isPending || (coverageType === "PARTIAL" && !amount)}
          >
            <Plus className="size-4" />
            Add
          </Button>
        </div>
      )}
    </div>
  );
}
