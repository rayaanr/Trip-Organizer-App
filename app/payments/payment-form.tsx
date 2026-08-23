"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { createPayment, updatePayment } from "@/app/payments/actions";
import { Plus } from "lucide-react";
import type { Member, PaymentTransaction } from "@/app/generated/prisma/client";

export function PaymentForm({
  sessionId,
  members,
  payment,
  defaultMemberId,
  trigger,
}: {
  sessionId: string;
  members: Pick<Member, "id" | "fullName">[];
  payment?: PaymentTransaction;
  defaultMemberId?: string;
  trigger?: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [memberId, setMemberId] = useState(payment?.memberId ?? defaultMemberId ?? "");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const isEdit = !!payment;

  function handleSubmit(formData: FormData) {
    const amount = Number(formData.get("amount"));
    const date = formData.get("date") as string;
    const method = (formData.get("method") as string) || undefined;
    const note = (formData.get("note") as string) || undefined;

    if (!memberId) {
      toast.error("Choose a member.");
      return;
    }
    if (!amount || amount <= 0) {
      toast.error("Enter a valid amount.");
      return;
    }

    startTransition(async () => {
      if (isEdit) {
        await updatePayment(payment.id, { amount, date, method, note });
        toast.success("Payment updated.");
      } else {
        await createPayment({ memberId, sessionId, amount, date, method, note });
        toast.success("Payment recorded.");
      }
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          trigger ?? (
            <Button>
              <Plus className="size-4" />
              Add Payment
            </Button>
          )
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Payment" : "Record Payment"}</DialogTitle>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          {!isEdit && (
            <div className="space-y-2">
              <Label>Member</Label>
              <Select value={memberId} onValueChange={(v) => setMemberId(v ?? "")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a member...">
                    {(v: string) => members.find((m) => m.id === v)?.fullName ?? v}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount</Label>
              <Input id="amount" name="amount" type="number" step="0.01" defaultValue={payment?.amount} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                name="date"
                type="date"
                defaultValue={
                  payment?.date ? payment.date.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10)
                }
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="method">Method</Label>
            <Input id="method" name="method" placeholder="Cash, bank transfer, ..." defaultValue={payment?.method ?? ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="note">Note</Label>
            <Textarea id="note" name="note" defaultValue={payment?.note ?? ""} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isEdit ? "Save changes" : "Record payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
