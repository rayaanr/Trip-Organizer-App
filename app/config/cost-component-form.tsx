"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { createCostComponent, updateCostComponent } from "@/app/config/actions";
import { Plus } from "lucide-react";
import type { AppliesPer, CostComponent } from "@/app/generated/prisma/client";

const APPLIES_PER_OPTIONS: { value: AppliesPer; label: string }[] = [
  { value: "PER_MEMBER", label: "Per member" },
  { value: "PER_ROOM", label: "Per room" },
];

export function CostComponentForm({
  sessionId,
  component,
  trigger,
}: {
  sessionId: string;
  component?: CostComponent;
  trigger?: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [mandatory, setMandatory] = useState(component?.mandatory ?? true);
  const [appliesPer, setAppliesPer] = useState<AppliesPer>(component?.appliesPer ?? "PER_MEMBER");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const isEdit = !!component;

  function handleSubmit(formData: FormData) {
    const name = formData.get("name") as string;
    const notes = (formData.get("notes") as string) || undefined;

    if (!name.trim()) {
      toast.error("Name is required.");
      return;
    }

    startTransition(async () => {
      if (isEdit) {
        await updateCostComponent(component.id, { name, mandatory, appliesPer, notes });
        toast.success("Cost component updated.");
      } else {
        await createCostComponent({ sessionId, name, mandatory, appliesPer, notes });
        toast.success("Cost component created.");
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
              New Cost Component
            </Button>
          )
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Cost Component" : "New Cost Component"}</DialogTitle>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" defaultValue={component?.name} placeholder="Transport" required />
          </div>
          <div className="space-y-2">
            <Label>Applies per</Label>
            <Select value={appliesPer} onValueChange={(v) => setAppliesPer((v as AppliesPer) ?? "PER_MEMBER")}>
              <SelectTrigger className="w-full">
                <SelectValue>
                  {(v: AppliesPer) => APPLIES_PER_OPTIONS.find((o) => o.value === v)?.label ?? v}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {APPLIES_PER_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={mandatory} onCheckedChange={(c) => setMandatory(!!c)} />
            Mandatory for all participating members
          </label>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" name="notes" defaultValue={component?.notes ?? ""} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isEdit ? "Save changes" : "Create component"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
