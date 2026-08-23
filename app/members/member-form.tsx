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
import { createMember, updateMember } from "@/app/members/actions";
import { Plus } from "lucide-react";
import type { Member } from "@/app/generated/prisma/client";

export function MemberForm({ member, trigger }: { member?: Member; trigger?: React.ReactElement }) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const isEdit = !!member;

  function handleSubmit(formData: FormData) {
    const fullName = formData.get("fullName") as string;
    const nicNo = (formData.get("nicNo") as string) || undefined;
    const dob = (formData.get("dob") as string) || undefined;
    const phone = (formData.get("phone") as string) || undefined;
    const pickupLocation = (formData.get("pickupLocation") as string) || undefined;
    const notes = (formData.get("notes") as string) || undefined;

    if (!fullName.trim()) {
      toast.error("Full name is required.");
      return;
    }

    startTransition(async () => {
      if (isEdit) {
        await updateMember(member.id, { fullName, nicNo, dob, phone, pickupLocation, notes });
        toast.success("Member updated.");
      } else {
        await createMember({ fullName, nicNo, dob, phone, pickupLocation, notes });
        toast.success("Member added.");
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
              Add Member
            </Button>
          )
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Member" : "Add Member"}</DialogTitle>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" name="fullName" defaultValue={member?.fullName} required />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="nicNo">NIC No.</Label>
              <Input id="nicNo" name="nicNo" defaultValue={member?.nicNo ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dob">Date of birth</Label>
              <Input
                id="dob"
                name="dob"
                type="date"
                defaultValue={member?.dob ? member.dob.toISOString().slice(0, 10) : ""}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" name="phone" defaultValue={member?.phone ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pickupLocation">Default pickup location</Label>
              <Input id="pickupLocation" name="pickupLocation" defaultValue={member?.pickupLocation ?? ""} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" name="notes" defaultValue={member?.notes ?? ""} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isEdit ? "Save changes" : "Add member"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
