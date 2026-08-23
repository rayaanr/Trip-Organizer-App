"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TaskForm } from "@/app/tasks/task-form";
import {
  addAssignee,
  addChecklistItem,
  addComment,
  deleteChecklistItem,
  deleteTask,
  removeAssignee,
  toggleChecklistItem,
  updateTask,
} from "@/app/tasks/actions";
import { ArrowLeft, Trash2, X, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  GroupDefinition,
  GroupValue,
  Member,
  Task,
  TaskAssignee,
  TaskChecklistItem,
  TaskComment,
  TaskStatus,
} from "@/app/generated/prisma/client";

type TaskWithRelations = Task & {
  assignees: (TaskAssignee & { member: Member })[];
  checklistItems: TaskChecklistItem[];
  comments: TaskComment[];
};

const STATUSES: TaskStatus[] = ["NOT_STARTED", "IN_PROGRESS", "DONE", "BLOCKED"];

export function TaskDetail({
  task,
  allMembers,
  responsibilityGroups,
}: {
  task: TaskWithRelations;
  allMembers: Member[];
  responsibilityGroups: (GroupValue & { groupDefinition: GroupDefinition })[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [newChecklistLabel, setNewChecklistLabel] = useState("");
  const [newComment, setNewComment] = useState("");
  const [assigneeToAdd, setAssigneeToAdd] = useState("");

  const assignedIds = useMemo(() => new Set(task.assignees.map((a) => a.memberId)), [task.assignees]);
  const availableToAssign = allMembers.filter((m) => !assignedIds.has(m.id));

  function refresh() {
    router.refresh();
  }

  function handleStatusChange(status: TaskStatus | null) {
    if (!status) return;
    startTransition(async () => {
      await updateTask(task.id, { status });
      toast.success(`Status set to ${status.replace("_", " ")}.`);
      refresh();
    });
  }

  function handleToggleChecklist(item: TaskChecklistItem) {
    const nextDone = !item.isDone;
    startTransition(async () => {
      await toggleChecklistItem(item.id, task.id, nextDone);
      const willAllBeDone =
        nextDone && task.checklistItems.every((c) => (c.id === item.id ? true : c.isDone));
      if (willAllBeDone && task.status !== "DONE") {
        toast("All checklist items are done.", {
          action: {
            label: "Mark as Done",
            onClick: () => handleStatusChange("DONE"),
          },
        });
      }
      refresh();
    });
  }

  function handleAddChecklistItem() {
    if (!newChecklistLabel.trim()) return;
    startTransition(async () => {
      await addChecklistItem(task.id, newChecklistLabel.trim());
      setNewChecklistLabel("");
      refresh();
    });
  }

  function handleDeleteChecklistItem(id: string) {
    startTransition(async () => {
      await deleteChecklistItem(id, task.id);
      refresh();
    });
  }

  function handleAddAssignee() {
    if (!assigneeToAdd) return;
    startTransition(async () => {
      await addAssignee(task.id, assigneeToAdd);
      setAssigneeToAdd("");
      refresh();
    });
  }

  function handleRemoveAssignee(memberId: string) {
    startTransition(async () => {
      await removeAssignee(task.id, memberId);
      refresh();
    });
  }

  function handleAddComment() {
    if (!newComment.trim()) return;
    startTransition(async () => {
      await addComment(task.id, newComment.trim());
      setNewComment("");
      refresh();
    });
  }

  function handleDeleteTask() {
    if (!window.confirm("Delete this task? This can't be undone.")) return;
    startTransition(async () => {
      await deleteTask(task.id);
      toast.success("Task deleted.");
      router.push("/tasks");
    });
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <Link href="/tasks" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" />
        Back to Tasks
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">{task.title}</h1>
          {task.description && <p className="text-sm text-muted-foreground">{task.description}</p>}
        </div>
        <div className="flex shrink-0 gap-2">
          <TaskForm
            sessionId={task.sessionId}
            task={task}
            responsibilityGroups={responsibilityGroups}
            trigger={<Button variant="outline" size="sm">Edit</Button>}
          />
          <Button variant="outline" size="sm" onClick={handleDeleteTask} disabled={isPending}>
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select value={task.status} onValueChange={(v) => handleStatusChange(v as TaskStatus)} disabled={isPending}>
          <SelectTrigger size="sm" className="w-[150px]">
            <SelectValue>{(v: TaskStatus) => v.replace("_", " ")}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {s.replace("_", " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {task.priority && <Badge variant="secondary">{task.priority}</Badge>}
        {task.category && <Badge variant="secondary">{task.category}</Badge>}
        {task.dueDate && (
          <span className="text-sm text-muted-foreground">
            Due {new Date(task.dueDate).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}
          </span>
        )}
      </div>

      <Separator />

      <div className="space-y-2">
        <h2 className="text-sm font-semibold">Assignees</h2>
        <div className="flex flex-wrap gap-2">
          {task.assignees.length === 0 && <p className="text-sm text-muted-foreground">No one assigned yet.</p>}
          {task.assignees.map((a) => (
            <Badge key={a.id} variant="secondary" className="gap-1.5 py-1 pl-2.5 pr-1 font-normal">
              {a.member.fullName}
              <button
                type="button"
                onClick={() => handleRemoveAssignee(a.memberId)}
                className="rounded-full p-0.5 hover:bg-background/60"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
        {availableToAssign.length > 0 && (
          <div className="flex gap-2">
            <Select value={assigneeToAdd} onValueChange={(v) => setAssigneeToAdd(v ?? "")}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Add an assignee...">
                  {(v: string) => availableToAssign.find((m) => m.id === v)?.fullName ?? v}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {availableToAssign.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" onClick={handleAddAssignee} disabled={!assigneeToAdd || isPending}>
              <Plus className="size-4" />
              Add
            </Button>
          </div>
        )}
      </div>

      <Separator />

      <div className="space-y-2">
        <h2 className="text-sm font-semibold">Checklist</h2>
        <div className="space-y-1.5">
          {task.checklistItems.map((item) => (
            <div key={item.id} className="flex items-center gap-2 rounded-md border px-2.5 py-1.5">
              <Checkbox checked={item.isDone} onCheckedChange={() => handleToggleChecklist(item)} />
              <span className={cn("flex-1 text-sm", item.isDone && "text-muted-foreground line-through")}>
                {item.label}
              </span>
              <Button
                size="icon"
                variant="ghost"
                className="size-7"
                onClick={() => handleDeleteChecklistItem(item.id)}
                disabled={isPending}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            placeholder="Add a checklist item"
            value={newChecklistLabel}
            onChange={(e) => setNewChecklistLabel(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAddChecklistItem()}
          />
          <Button size="sm" variant="outline" onClick={handleAddChecklistItem} disabled={!newChecklistLabel.trim() || isPending}>
            <Plus className="size-4" />
            Add
          </Button>
        </div>
      </div>

      <Separator />

      <div className="space-y-2">
        <h2 className="text-sm font-semibold">Activity</h2>
        <div className="flex gap-2">
          <Textarea
            placeholder="Add a comment or note..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            className="min-h-[60px]"
          />
        </div>
        <Button size="sm" variant="outline" onClick={handleAddComment} disabled={!newComment.trim() || isPending}>
          Add comment
        </Button>
        <div className="space-y-2 pt-2">
          {task.comments.length === 0 && <p className="text-sm text-muted-foreground">No comments yet.</p>}
          {task.comments.map((c) => (
            <div key={c.id} className="rounded-md border px-3 py-2 text-sm">
              <p>{c.note}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {new Date(c.createdAt).toLocaleString(undefined, {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
