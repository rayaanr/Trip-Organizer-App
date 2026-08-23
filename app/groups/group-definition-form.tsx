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
import { createGroupDefinition, updateGroupDefinition } from "@/app/groups/actions";
import { Plus } from "lucide-react";
import type { GroupDefinition, GroupKind } from "@/app/generated/prisma/client";

const KINDS: { value: GroupKind; label: string }[] = [
  { value: "ROOT_STRUCTURAL", label: "Root / Structural (Family, Team, Department)" },
  { value: "TAG", label: "Tag (Age Group, Room Type)" },
  { value: "RESPONSIBILITY", label: "Responsibility (BBQ Team)" },
  { value: "BILLING_DIMENSION", label: "Billing Dimension" },
];

export function GroupDefinitionForm({ definition }: { definition?: GroupDefinition }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<GroupKind>(definition?.kind ?? "TAG");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const isEdit = !!definition;

  function handleSubmit(formData: FormData) {
    const name = formData.get("name") as string;
    const description = (formData.get("description") as string) || undefined;

    if (!name.trim()) {
      toast.error("Name is required.");
      return;
    }

    startTransition(async () => {
      if (isEdit) {
        await updateGroupDefinition(definition.id, { name, kind, description });
        toast.success("Group updated.");
      } else {
        await createGroupDefinition({ name, kind, description });
        toast.success("Group created.");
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
              New Group
            </Button>
          )
        }
      />

      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Group" : "New Group"}</DialogTitle>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" defaultValue={definition?.name} placeholder="Age Group" required />
          </div>
          <div className="space-y-2">
            <Label>Kind</Label>
            <Select value={kind} onValueChange={(v) => setKind(v as GroupKind)}>
              <SelectTrigger className="w-full">
                <SelectValue>{(v: GroupKind) => KINDS.find((k) => k.value === v)?.label ?? v}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {KINDS.map((k) => (
                  <SelectItem key={k.value} value={k.value}>
                    {k.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" defaultValue={definition?.description ?? ""} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isEdit ? "Save changes" : "Create group"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
