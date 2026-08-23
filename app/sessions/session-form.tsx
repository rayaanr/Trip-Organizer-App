"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { createSession, updateSession } from "@/app/sessions/actions";
import { Plus } from "lucide-react";
import type { Session } from "@/app/generated/prisma/client";

export function SessionForm({ session }: { session?: Session }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const isEdit = !!session;

  function handleSubmit(formData: FormData) {
    const name = formData.get("name") as string;
    const year = Number(formData.get("year"));
    const startDate = (formData.get("startDate") as string) || undefined;
    const endDate = (formData.get("endDate") as string) || undefined;
    const location = (formData.get("location") as string) || undefined;
    const paymentDueDate = (formData.get("paymentDueDate") as string) || undefined;
    const notes = (formData.get("notes") as string) || undefined;

    if (!name.trim() || !year) {
      toast.error("Name and year are required.");
      return;
    }

    startTransition(async () => {
      if (isEdit) {
        await updateSession(session.id, { name, year, startDate, endDate, location, paymentDueDate, notes });
        toast.success("Session updated.");
      } else {
        await createSession({ name, year, startDate, endDate, location, paymentDueDate, notes });
        toast.success("Session created.");
      }
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          isEdit ? (
            <Button variant="outline" size="sm">
              Edit
            </Button>
          ) : (
            <Button>
              <Plus className="size-4" />
              New Session
            </Button>
          )
        }
      />

      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Session" : "New Session"}</DialogTitle>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" defaultValue={session?.name} placeholder="Annual Trip 2026" required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="year">Year</Label>
              <Input
                id="year"
                name="year"
                type="number"
                defaultValue={session?.year ?? new Date().getFullYear()}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input id="location" name="location" defaultValue={session?.location ?? ""} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start date</Label>
              <Input
                id="startDate"
                name="startDate"
                type="date"
                defaultValue={session?.startDate ? session.startDate.toISOString().slice(0, 10) : ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End date</Label>
              <Input
                id="endDate"
                name="endDate"
                type="date"
                defaultValue={session?.endDate ? session.endDate.toISOString().slice(0, 10) : ""}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="paymentDueDate">Payment due date</Label>
            <Input
              id="paymentDueDate"
              name="paymentDueDate"
              type="date"
              defaultValue={session?.paymentDueDate ? session.paymentDueDate.toISOString().slice(0, 10) : ""}
            />
            <p className="text-xs text-muted-foreground">Used to flag outstanding balances as overdue.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" name="notes" defaultValue={session?.notes ?? ""} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isEdit ? "Save changes" : "Create session"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
