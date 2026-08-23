"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X } from "lucide-react";
import { updateTask } from "@/app/tasks/actions";
import { cn } from "@/lib/utils";
import type { Member, Task, TaskAssignee, TaskChecklistItem, TaskComment, TaskStatus } from "@/app/generated/prisma/client";

type TaskWithRelations = Task & {
  assignees: (TaskAssignee & { member: Member })[];
  checklistItems: TaskChecklistItem[];
  comments: TaskComment[];
};

const STATUSES: TaskStatus[] = ["NOT_STARTED", "IN_PROGRESS", "DONE", "BLOCKED"];

const STATUS_STYLES: Record<TaskStatus, string> = {
  NOT_STARTED: "bg-muted text-muted-foreground",
  IN_PROGRESS: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
  DONE: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  BLOCKED: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
};

type GroupBy = "status" | "assignee" | "category";
type BoardFilter = "overdue" | "unassigned";

function isOverdue(task: TaskWithRelations) {
  return task.dueDate != null && task.status !== "DONE" && new Date(task.dueDate) < new Date();
}

export function TaskBoard({
  tasks,
  initialFilter,
}: {
  tasks: TaskWithRelations[];
  initialFilter?: BoardFilter;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [groupBy, setGroupBy] = useState<GroupBy>("status");
  const [activeFilter, setActiveFilter] = useState<BoardFilter | undefined>(initialFilter);

  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === "DONE").length;
    const overdue = tasks.filter(isOverdue).length;
    const unassigned = tasks.filter((t) => t.assignees.length === 0).length;
    return {
      total,
      done,
      completion: total === 0 ? 0 : Math.round((done / total) * 100),
      overdue,
      unassigned,
    };
  }, [tasks]);

  const visibleTasks = useMemo(() => {
    if (activeFilter === "overdue") return tasks.filter(isOverdue);
    if (activeFilter === "unassigned") return tasks.filter((t) => t.assignees.length === 0);
    return tasks;
  }, [tasks, activeFilter]);

  const groups = useMemo(() => {
    if (groupBy === "status") {
      return STATUSES.map((s) => ({
        key: s,
        label: s.replace("_", " "),
        tasks: visibleTasks.filter((t) => t.status === s),
      }));
    }
    if (groupBy === "assignee") {
      const map = new Map<string, { label: string; tasks: TaskWithRelations[] }>();
      for (const t of visibleTasks) {
        if (t.assignees.length === 0) {
          const g = map.get("__unassigned__") ?? { label: "Unassigned", tasks: [] };
          g.tasks.push(t);
          map.set("__unassigned__", g);
          continue;
        }
        for (const a of t.assignees) {
          const g = map.get(a.memberId) ?? { label: a.member.fullName, tasks: [] };
          g.tasks.push(t);
          map.set(a.memberId, g);
        }
      }
      return Array.from(map.entries()).map(([key, g]) => ({ key, ...g }));
    }
    // category
    const map = new Map<string, TaskWithRelations[]>();
    for (const t of visibleTasks) {
      const key = t.category || "Uncategorized";
      map.set(key, [...(map.get(key) ?? []), t]);
    }
    return Array.from(map.entries()).map(([key, ts]) => ({ key, label: key, tasks: ts }));
  }, [visibleTasks, groupBy]);

  function handleStatusChange(taskId: string, status: TaskStatus) {
    startTransition(async () => {
      await updateTask(taskId, { status });
      toast.success(`Status set to ${status.replace("_", " ")}.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
        <div className="flex flex-wrap gap-4 text-sm">
          <span>
            <span className="font-medium tabular-nums">{stats.completion}%</span>{" "}
            <span className="text-muted-foreground">complete</span>
          </span>
          <span>
            <span className="font-medium tabular-nums">
              {stats.done}/{stats.total}
            </span>{" "}
            <span className="text-muted-foreground">done</span>
          </span>
          <button
            type="button"
            className={cn("hover:underline", stats.overdue > 0 && "text-red-600 dark:text-red-400")}
            onClick={() => setActiveFilter((f) => (f === "overdue" ? undefined : "overdue"))}
          >
            <span className="font-medium tabular-nums">{stats.overdue}</span>{" "}
            <span className={stats.overdue > 0 ? "" : "text-muted-foreground"}>overdue</span>
          </button>
          <button
            type="button"
            className="hover:underline"
            onClick={() => setActiveFilter((f) => (f === "unassigned" ? undefined : "unassigned"))}
          >
            <span className="font-medium tabular-nums">{stats.unassigned}</span>{" "}
            <span className="text-muted-foreground">unassigned</span>
          </button>
        </div>
        <Select value={groupBy} onValueChange={(v) => setGroupBy((v as GroupBy) ?? "status")}>
          <SelectTrigger size="sm" className="w-[160px]">
            <SelectValue>
              {(v: GroupBy) => `Group by ${v}`}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="status">Group by status</SelectItem>
            <SelectItem value="assignee">Group by assignee</SelectItem>
            <SelectItem value="category">Group by category</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {activeFilter && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Filtered to:</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
            {activeFilter}
            <button type="button" onClick={() => setActiveFilter(undefined)} className="rounded-full hover:opacity-70">
              <X className="size-3" />
            </button>
          </span>
        </div>
      )}

      <div className="flex gap-4 overflow-x-auto pb-2">
        {groups.map((group) => (
          <div key={group.key} className="w-72 shrink-0 space-y-2">
            <h3 className="flex items-center justify-between text-sm font-semibold">
              {group.label}
              <span className="tabular-nums text-muted-foreground">{group.tasks.length}</span>
            </h3>
            <div className="space-y-2">
              {group.tasks.length === 0 && (
                <p className="text-xs text-muted-foreground">No tasks.</p>
              )}
              {group.tasks.map((task) => {
                const done = task.checklistItems.filter((c) => c.isDone).length;
                const overdue = isOverdue(task);
                return (
                  <Card key={task.id}>
                    <CardHeader className="space-y-1.5 p-3">
                      <Link href={`/tasks/${task.id}`} className="text-sm font-medium hover:underline">
                        {task.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {task.priority && (
                          <Badge variant="secondary" className="font-normal">
                            {task.priority}
                          </Badge>
                        )}
                        {task.category && groupBy !== "category" && (
                          <Badge variant="secondary" className="font-normal">
                            {task.category}
                          </Badge>
                        )}
                        {task.checklistItems.length > 0 && (
                          <span className="text-xs text-muted-foreground">
                            {done}/{task.checklistItems.length} checked
                          </span>
                        )}
                      </div>
                      {task.dueDate && (
                        <p className={cn("text-xs", overdue ? "font-medium text-red-600 dark:text-red-400" : "text-muted-foreground")}>
                          Due {new Date(task.dueDate).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                          {overdue && " — overdue"}
                        </p>
                      )}
                      {task.assignees.length > 0 && groupBy !== "assignee" && (
                        <p className="text-xs text-muted-foreground">
                          {task.assignees.map((a) => a.member.fullName).join(", ")}
                        </p>
                      )}
                    </CardHeader>
                    <CardContent className="p-3 pt-0">
                      <Select
                        value={task.status}
                        onValueChange={(v) => v && handleStatusChange(task.id, v as TaskStatus)}
                        disabled={isPending}
                      >
                        <SelectTrigger size="sm" className="w-full">
                          <SelectValue>{(v: TaskStatus) => v.replace("_", " ")}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                              <span className={cn("rounded-full px-1.5 py-0.5 text-xs", STATUS_STYLES[s])}>
                                {s.replace("_", " ")}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
