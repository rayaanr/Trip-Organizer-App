"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MemberDetailSheet } from "@/app/members/member-detail-sheet";
import { bulkAssignGroup, bulkSetParticipation } from "@/app/members/actions";
import { cn } from "@/lib/utils";
import type {
  CostComponent,
  GroupDefinition,
  GroupValue,
  Member,
  MemberGroupAssignment,
  MemberSessionParticipation,
  MemberSponsorship,
  ParticipationStatus,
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

const STATUSES: ParticipationStatus[] = ["PARTICIPATING", "NOT_PARTICIPATING", "TENTATIVE", "WAITLISTED"];

const STATUS_STYLES: Record<ParticipationStatus, string> = {
  PARTICIPATING: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  NOT_PARTICIPATING: "bg-muted text-muted-foreground",
  TENTATIVE: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  WAITLISTED: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
};

export function MembersTable({
  members,
  sessionId,
  rootDefs,
  assignableDefinitions,
  sponsorships,
  costComponents,
  initialStatusFilter,
  initialRootGroupFilter,
}: {
  members: MemberWithRelations[];
  sessionId: string;
  rootDefs: (GroupDefinition & { values: GroupValue[] })[];
  assignableDefinitions: (GroupDefinition & { values: GroupValue[] })[];
  sponsorships: SponsorshipWithRelations[];
  costComponents: CostComponent[];
  initialStatusFilter?: string;
  initialRootGroupFilter?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [statusFilter, setStatusFilter] = useState<ParticipationStatus | "ALL">(
    (initialStatusFilter as ParticipationStatus | "ALL") ?? "ALL",
  );
  const [rootGroupFilter, setRootGroupFilter] = useState<string>(initialRootGroupFilter ?? "ALL");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [activeMemberId, setActiveMemberId] = useState<string | null>(null);
  const [bulkGroupDefId, setBulkGroupDefId] = useState("");
  const [bulkGroupValueId, setBulkGroupValueId] = useState("");

  const filtered = useMemo(() => {
    return members.filter((m) => {
      const status = m.participations[0]?.status ?? "TENTATIVE";
      if (statusFilter !== "ALL" && status !== statusFilter) return false;
      if (rootGroupFilter !== "ALL") {
        const hasRoot = m.groupAssignments.some((a) => a.groupValueId === rootGroupFilter);
        if (!hasRoot) return false;
      }
      return true;
    });
  }, [members, statusFilter, rootGroupFilter]);

  const activeMember = members.find((m) => m.id === activeMemberId) ?? null;
  const bulkDef = assignableDefinitions.find((d) => d.id === bulkGroupDefId);

  function toggleAll(checked: boolean) {
    setSelected(checked ? new Set(filtered.map((m) => m.id)) : new Set());
  }

  function toggleOne(id: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function refresh() {
    router.refresh();
  }

  function handleBulkStatus(status: ParticipationStatus) {
    startTransition(async () => {
      await bulkSetParticipation(Array.from(selected), sessionId, status);
      toast.success(`Updated status for ${selected.size} member(s).`);
      setSelected(new Set());
      refresh();
    });
  }

  function handleBulkAssign() {
    if (!bulkGroupValueId) return;
    startTransition(async () => {
      await bulkAssignGroup(Array.from(selected), sessionId, bulkGroupValueId);
      toast.success(`Assigned group to ${selected.size} member(s).`);
      setSelected(new Set());
      setBulkGroupDefId("");
      setBulkGroupValueId("");
      refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-muted-foreground">Filter:</span>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter((v as ParticipationStatus | "ALL") ?? "ALL")}>
          <SelectTrigger size="sm" className="w-[170px]">
            <SelectValue placeholder="Status">
              {(v: ParticipationStatus | "ALL") => (v === "ALL" ? "All statuses" : v.replace("_", " "))}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All statuses</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s.replace("_", " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={rootGroupFilter} onValueChange={(v) => setRootGroupFilter(v ?? "ALL")}>
          <SelectTrigger size="sm" className="w-[190px]">
            <SelectValue placeholder="Root group">
              {(v: string) => {
                if (v === "ALL") return "All root groups";
                for (const d of rootDefs) {
                  const match = d.values.find((val) => val.id === v);
                  if (match) return `${d.name}: ${match.label}`;
                }
                return v;
              }}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All root groups</SelectItem>
            {rootDefs.flatMap((d) =>
              d.values.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {d.name}: {v.label}
                </SelectItem>
              )),
            )}
          </SelectContent>
        </Select>
      </div>

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border bg-accent/50 p-3">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <Select onValueChange={(v) => v && handleBulkStatus(v as ParticipationStatus)} disabled={isPending}>
            <SelectTrigger size="sm" className="w-[190px]">
              <SelectValue placeholder="Set status..." />
            </SelectTrigger>
            <SelectContent>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s.replace("_", " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={bulkGroupDefId}
            onValueChange={(v) => {
              setBulkGroupDefId(v ?? "");
              setBulkGroupValueId("");
            }}
          >
            <SelectTrigger size="sm" className="w-[150px]">
              <SelectValue placeholder="Group..." />
            </SelectTrigger>
            <SelectContent>
              {assignableDefinitions.map((d) => (
                <SelectItem key={d.id} value={d.id}>
                  {d.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={bulkGroupValueId} onValueChange={(v) => setBulkGroupValueId(v ?? "")} disabled={!bulkDef}>
            <SelectTrigger size="sm" className="w-[150px]">
              <SelectValue placeholder="Value..." />
            </SelectTrigger>
            <SelectContent>
              {bulkDef?.values.map((v) => (
                <SelectItem key={v.id} value={v.id}>
                  {v.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" variant="outline" onClick={handleBulkAssign} disabled={!bulkGroupValueId || isPending}>
            Assign group
          </Button>

          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            Clear selection
          </Button>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  checked={filtered.length > 0 && selected.size === filtered.length}
                  onCheckedChange={(c) => toggleAll(!!c)}
                />
              </TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Root group</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                  No members match this filter.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((m) => {
              const status = m.participations[0]?.status ?? "TENTATIVE";
              const rootAssignment = m.groupAssignments.find(
                (a) => a.groupValue.groupDefinition.kind === "ROOT_STRUCTURAL",
              );
              return (
                <TableRow
                  key={m.id}
                  className="cursor-pointer"
                  onClick={() => setActiveMemberId(m.id)}
                >
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={selected.has(m.id)}
                      onCheckedChange={(c) => toggleOne(m.id, !!c)}
                    />
                  </TableCell>
                  <TableCell className="font-medium">{m.fullName}</TableCell>
                  <TableCell className="text-muted-foreground">{m.phone ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {rootAssignment
                      ? `${rootAssignment.groupValue.label}${rootAssignment.relationLabel ? ` — ${rootAssignment.relationLabel}` : ""}`
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATUS_STYLES[status])}>
                      {status.replace("_", " ")}
                    </span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <MemberDetailSheet
        member={activeMember}
        sessionId={sessionId}
        assignableDefinitions={assignableDefinitions}
        allMembers={members}
        sponsorships={sponsorships}
        costComponents={costComponents}
        open={!!activeMember}
        onOpenChange={(o) => !o && setActiveMemberId(null)}
      />
    </div>
  );
}
