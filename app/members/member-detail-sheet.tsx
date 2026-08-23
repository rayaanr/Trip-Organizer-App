"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  assignGroup,
  removeGroupAssignment,
  setParticipation,
  setPickupOverride,
  suggestPickupLocation,
} from "@/app/members/actions";
import { listMemberCharges } from "@/app/config/actions";
import { getMemberBalance, listPayments } from "@/app/payments/actions";
import { SponsorshipSection } from "@/app/members/sponsorship-section";
import { X, Plus } from "lucide-react";
import type {
  CostComponent,
  GroupDefinition,
  GroupValue,
  Member,
  MemberCharge,
  MemberGroupAssignment,
  MemberSessionParticipation,
  MemberSponsorship,
  ParticipationStatus,
  PaymentTransaction,
  SponsorshipCoverage,
} from "@/app/generated/prisma/client";

type ChargeWithRelations = MemberCharge & { costComponent: CostComponent; payer: Member | null };
type Balance = { totalCharged: number; totalPaid: number; balance: number };

const STATUSES: ParticipationStatus[] = ["PARTICIPATING", "NOT_PARTICIPATING", "TENTATIVE", "WAITLISTED"];

type MemberWithRelations = Member & {
  participations: MemberSessionParticipation[];
  groupAssignments: (MemberGroupAssignment & { groupValue: GroupValue & { groupDefinition: GroupDefinition } })[];
};

type SponsorshipWithRelations = MemberSponsorship & {
  dependent: Member;
  sponsor: Member;
  coverage: (SponsorshipCoverage & { costComponent: CostComponent | null })[];
};

export function MemberDetailSheet({
  member,
  sessionId,
  assignableDefinitions,
  allMembers,
  sponsorships,
  costComponents,
  open,
  onOpenChange,
}: {
  member: MemberWithRelations | null;
  sessionId: string;
  assignableDefinitions: (GroupDefinition & { values: GroupValue[] })[];
  allMembers: MemberWithRelations[];
  sponsorships: SponsorshipWithRelations[];
  costComponents: CostComponent[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedDefId, setSelectedDefId] = useState<string>("");
  const [selectedValueId, setSelectedValueId] = useState<string>("");
  const [relationLabel, setRelationLabel] = useState("");
  const [pickupValue, setPickupValue] = useState(member?.participations[0]?.pickupLocationOverride ?? "");
  const [pickupSuggestion, setPickupSuggestion] = useState<string | null>(null);
  const [charges, setCharges] = useState<ChargeWithRelations[]>([]);
  const [balance, setBalance] = useState<Balance | null>(null);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);

  const memberId = member?.id;
  useEffect(() => {
    if (!memberId) return;
    listMemberCharges(memberId, sessionId).then(setCharges);
    getMemberBalance(memberId, sessionId).then(setBalance);
    listPayments(sessionId, memberId).then(setPayments);
  }, [memberId, sessionId]);

  if (!member) return null;

  const participation = member.participations[0];
  const selectedDef = assignableDefinitions.find((d) => d.id === selectedDefId);

  function refresh() {
    router.refresh();
  }

  function handleStatusChange(value: ParticipationStatus | null) {
    if (!value || !member) return;
    startTransition(async () => {
      await setParticipation(member.id, sessionId, value);
      toast.success(`Status set to ${value}.`);
      refresh();
    });
  }

  async function handleAddAssignment() {
    if (!selectedValueId || !member) return;
    startTransition(async () => {
      await assignGroup(member.id, sessionId, selectedValueId, relationLabel || undefined);
      toast.success("Group assigned.");
      setSelectedDefId("");
      setSelectedValueId("");
      setRelationLabel("");
      refresh();

      if (selectedDef?.kind === "ROOT_STRUCTURAL") {
        const suggestion = await suggestPickupLocation(selectedValueId, sessionId, member.id);
        if (suggestion) setPickupSuggestion(suggestion);
      }
    });
  }

  function handleRemoveAssignment(assignmentId: string) {
    startTransition(async () => {
      await removeGroupAssignment(assignmentId);
      refresh();
    });
  }

  function handleSavePickup() {
    if (!member) return;
    startTransition(async () => {
      await setPickupOverride(member.id, sessionId, pickupValue || null);
      toast.success("Pickup location saved.");
      refresh();
    });
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{member.fullName}</SheetTitle>
          <SheetDescription>{member.phone || member.nicNo || "No contact info on file"}</SheetDescription>
        </SheetHeader>

        <div className="space-y-6 overflow-y-auto px-4 pb-4">
          <div className="space-y-2">
            <Label>Participation status</Label>
            <Select
              value={participation?.status ?? "TENTATIVE"}
              onValueChange={handleStatusChange}
              disabled={isPending}
            >
              <SelectTrigger className="w-full">
                <SelectValue>{(v: ParticipationStatus) => v.replace("_", " ")}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.replace("_", " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>Group assignments</Label>
            <div className="flex flex-wrap gap-2">
              {member.groupAssignments.length === 0 && (
                <p className="text-sm text-muted-foreground">No groups assigned yet.</p>
              )}
              {member.groupAssignments.map((a) => (
                <Badge key={a.id} variant="secondary" className="gap-1.5 py-1 pl-2.5 pr-1 font-normal">
                  {a.groupValue.groupDefinition.name}: {a.groupValue.label}
                  {a.relationLabel && ` — ${a.relationLabel}`}
                  <button
                    type="button"
                    onClick={() => handleRemoveAssignment(a.id)}
                    className="rounded-full p-0.5 hover:bg-background/60"
                  >
                    <X className="size-3" />
                  </button>
                </Badge>
              ))}
            </div>

            <div className="space-y-2 rounded-md border p-3">
              <div className="grid grid-cols-2 gap-2">
                <Select
                  value={selectedDefId}
                  onValueChange={(v) => {
                    setSelectedDefId(v ?? "");
                    setSelectedValueId("");
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Group" />
                  </SelectTrigger>
                  <SelectContent>
                    {assignableDefinitions.map((d) => (
                      <SelectItem key={d.id} value={d.id}>
                        {d.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={selectedValueId} onValueChange={(v) => setSelectedValueId(v ?? "")} disabled={!selectedDef}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Value" />
                  </SelectTrigger>
                  <SelectContent>
                    {selectedDef?.values.map((v) => (
                      <SelectItem key={v.id} value={v.id}>
                        {v.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {selectedDef?.kind === "ROOT_STRUCTURAL" && (
                <Input
                  placeholder="Relation label (e.g. Head of Family, Spouse, Child)"
                  value={relationLabel}
                  onChange={(e) => setRelationLabel(e.target.value)}
                />
              )}
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={handleAddAssignment}
                disabled={!selectedValueId || isPending}
              >
                <Plus className="size-4" />
                Assign
              </Button>
            </div>
          </div>

          <Separator />

          <SponsorshipSection
            member={member}
            sessionId={sessionId}
            allMembers={allMembers}
            sponsorships={sponsorships}
            costComponents={costComponents}
          />

          <Separator />

          <div className="space-y-2">
            <Label>Charges</Label>
            {charges.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No charges computed yet — run Recalculate Charges in Session Config.
              </p>
            ) : (
              <div className="space-y-1.5">
                {charges.map((c) => (
                  <div key={c.id} className="flex items-center justify-between rounded-md border px-2.5 py-1.5 text-sm">
                    <span>{c.costComponent.name}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {c.amount}
                      {c.payer && c.payer.id !== c.memberId && ` — paid by ${c.payer.fullName}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>Balance</Label>
            {balance && (
              <div className="flex items-center justify-between rounded-md border px-2.5 py-1.5 text-sm tabular-nums">
                <span className="text-muted-foreground">
                  Charged {balance.totalCharged.toFixed(2)} — Paid {balance.totalPaid.toFixed(2)}
                </span>
                <span className="font-medium">{balance.balance.toFixed(2)}</span>
              </div>
            )}
            {payments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payments recorded yet.</p>
            ) : (
              <div className="space-y-1.5">
                {payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between rounded-md border px-2.5 py-1.5 text-sm">
                    <span className="text-muted-foreground">
                      {new Date(p.date).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}
                      {p.method && ` — ${p.method}`}
                    </span>
                    <span className="tabular-nums font-medium">{p.amount.toFixed(2)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="pickupOverride">Pickup location (this session)</Label>
            <Input
              id="pickupOverride"
              value={pickupValue}
              onChange={(e) => setPickupValue(e.target.value)}
              placeholder={member.pickupLocation ?? "No default set"}
            />
            {pickupSuggestion && pickupSuggestion !== pickupValue && (
              <button
                type="button"
                className="text-xs text-primary underline underline-offset-2"
                onClick={() => setPickupValue(pickupSuggestion)}
              >
                Use suggested: {pickupSuggestion} (from same root group)
              </button>
            )}
            <Button size="sm" variant="outline" onClick={handleSavePickup} disabled={isPending}>
              Save pickup location
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
