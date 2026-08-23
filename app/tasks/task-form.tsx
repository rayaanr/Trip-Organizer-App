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
import { createTask, updateTask } from "@/app/tasks/actions";
import { Plus } from "lucide-react";
import type { GroupDefinition, GroupValue, Task } from "@/app/generated/prisma/client";

export function TaskForm({
  sessionId,
  task,
  responsibilityGroups,
  trigger,
}: {
  sessionId: string;
  task?: Task;
  responsibilityGroups?: (GroupValue & { groupDefinition: GroupDefinition })[];
  trigger?: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [responsibilityGroupValueId, setResponsibilityGroupValueId] = useState(
    task?.responsibilityGroupValueId ?? "__none__",
  );
  const router = useRouter();
  const isEdit = !!task;

  function handleSubmit(formData: FormData) {
    const title = formData.get("title") as string;
    const description = (formData.get("description") as string) || undefined;
    const priority = (formData.get("priority") as string) || undefined;
    const dueDate = (formData.get("dueDate") as string) || undefined;
    const category = (formData.get("category") as string) || undefined;
    const responsibilityId = responsibilityGroupValueId === "__none__" ? null : responsibilityGroupValueId;

    if (!title.trim()) {
      toast.error("Title is required.");
      return;
    }

    startTransition(async () => {
      if (isEdit) {
        await updateTask(task.id, {
          title,
          description,
          priority,
          dueDate,
          category,
          responsibilityGroupValueId: responsibilityId,
        });
        toast.success("Task updated.");
      } else {
        await createTask({
          sessionId,
          title,
          description,
          priority,
          dueDate,
          category,
          responsibilityGroupValueId: responsibilityId ?? undefined,
        });
        toast.success("Task created.");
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
              New Task
            </Button>
          )
        }
      />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Task" : "New Task"}</DialogTitle>
        </DialogHeader>
        <form action={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" placeholder="Plan games" defaultValue={task?.title} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" defaultValue={task?.description ?? ""} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Input id="priority" name="priority" placeholder="Low / Medium / High" defaultValue={task?.priority ?? ""} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dueDate">Due date</Label>
              <Input
                id="dueDate"
                name="dueDate"
                type="date"
                defaultValue={task?.dueDate ? task.dueDate.toISOString().slice(0, 10) : ""}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Input id="category" name="category" placeholder="Logistics, Food, ..." defaultValue={task?.category ?? ""} />
          </div>
          {responsibilityGroups && responsibilityGroups.length > 0 && (
            <div className="space-y-2">
              <Label>Linked responsibility group</Label>
              <Select value={responsibilityGroupValueId} onValueChange={(v) => setResponsibilityGroupValueId(v ?? "__none__")}>
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {(v: string) =>
                      v === "__none__"
                        ? "None"
                        : (() => {
                            const g = responsibilityGroups.find((g) => g.id === v);
                            return g ? `${g.groupDefinition.name}: ${g.label}` : v;
                          })()
                    }
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">None</SelectItem>
                  {responsibilityGroups.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {g.groupDefinition.name}: {g.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Shown on that group&apos;s broadcast report as the linked responsibility.
              </p>
            </div>
          )}
          <DialogFooter>
            <Button type="submit" disabled={isPending}>
              {isEdit ? "Save changes" : "Create task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
