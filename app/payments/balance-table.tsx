"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PaymentForm } from "@/app/payments/payment-form";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Plus } from "lucide-react";
import type { Member } from "@/app/generated/prisma/client";

type Balance = { memberId: string; memberName: string; totalCharged: number; totalPaid: number; balance: number };

function statusFor(b: Balance): { label: string; className: string } {
  if (b.totalCharged === 0) return { label: "No charges", className: "bg-muted text-muted-foreground" };
  if (b.balance <= 0) return { label: "Paid in full", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" };
  if (b.totalPaid > 0) return { label: "Partial", className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" };
  return { label: "Unpaid", className: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" };
}

export function BalanceTable({
  balances,
  sessionId,
  members,
}: {
  balances: Balance[];
  sessionId: string;
  members: Pick<Member, "id" | "fullName">[];
}) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Member</TableHead>
            <TableHead className="text-right">Charged</TableHead>
            <TableHead className="text-right">Paid</TableHead>
            <TableHead className="text-right">Balance</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {balances.length === 0 && (
            <TableRow>
              <TableCell colSpan={6} className="text-center text-sm text-muted-foreground">
                No participating members yet.
              </TableCell>
            </TableRow>
          )}
          {balances.map((b) => {
            const status = statusFor(b);
            return (
              <TableRow key={b.memberId}>
                <TableCell className="font-medium">{b.memberName}</TableCell>
                <TableCell className="text-right tabular-nums">{b.totalCharged.toFixed(2)}</TableCell>
                <TableCell className="text-right tabular-nums">{b.totalPaid.toFixed(2)}</TableCell>
                <TableCell className="text-right tabular-nums font-medium">{b.balance.toFixed(2)}</TableCell>
                <TableCell>
                  <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", status.className)}>
                    {status.label}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <PaymentForm
                    sessionId={sessionId}
                    members={members}
                    defaultMemberId={b.memberId}
                    trigger={
                      <Button size="sm" variant="outline">
                        <Plus className="size-4" />
                        Payment
                      </Button>
                    }
                  />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
