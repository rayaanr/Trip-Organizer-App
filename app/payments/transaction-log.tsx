"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PaymentForm } from "@/app/payments/payment-form";
import { deletePayment } from "@/app/payments/actions";
import { Trash2, Pencil } from "lucide-react";
import type { Member, PaymentTransaction } from "@/app/generated/prisma/client";

type PaymentWithMember = PaymentTransaction & { member: Member };

export function TransactionLog({
  payments,
  sessionId,
  members,
}: {
  payments: PaymentWithMember[];
  sessionId: string;
  members: Pick<Member, "id" | "fullName">[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [memberFilter, setMemberFilter] = useState<string>("ALL");

  const filtered = useMemo(
    () => (memberFilter === "ALL" ? payments : payments.filter((p) => p.memberId === memberFilter)),
    [payments, memberFilter],
  );

  function handleDelete(id: string) {
    if (!window.confirm("Delete this payment? This can't be undone.")) return;
    startTransition(async () => {
      await deletePayment(id);
      toast.success("Payment deleted.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-muted-foreground">Filter:</span>
        <Select value={memberFilter} onValueChange={(v) => setMemberFilter(v ?? "ALL")}>
          <SelectTrigger size="sm" className="w-[190px]">
            <SelectValue placeholder="Member">
              {(v: string) => (v === "ALL" ? "All members" : members.find((m) => m.id === v)?.fullName ?? v)}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All members</SelectItem>
            {members.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.fullName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Note</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-sm text-muted-foreground">
                  No payments recorded yet.
                </TableCell>
              </TableRow>
            )}
            {filtered.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="font-medium">{p.member.fullName}</TableCell>
                <TableCell className="text-right tabular-nums">{p.amount.toFixed(2)}</TableCell>
                <TableCell className="text-muted-foreground">
                  {new Date(p.date).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}
                </TableCell>
                <TableCell className="text-muted-foreground">{p.method ?? "—"}</TableCell>
                <TableCell className="max-w-[200px] truncate text-muted-foreground">{p.note ?? "—"}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <PaymentForm
                      sessionId={sessionId}
                      members={members}
                      payment={p}
                      trigger={
                        <Button size="icon" variant="ghost" className="size-8">
                          <Pencil className="size-4" />
                        </Button>
                      }
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-8"
                      onClick={() => handleDelete(p.id)}
                      disabled={isPending}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
