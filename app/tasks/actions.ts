"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import type { TaskStatus } from "@/app/generated/prisma/client";

export async function listTasks(sessionId: string) {
  return prisma.task.findMany({
    where: { sessionId },
    include: {
      assignees: { include: { member: true } },
      checklistItems: { orderBy: { sortOrder: "asc" } },
      comments: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function listAllMembers() {
  return prisma.member.findMany({ orderBy: { fullName: "asc" } });
}

export async function listResponsibilityGroupValues(sessionId: string) {
  return prisma.groupValue.findMany({
    where: {
      groupDefinition: {
        kind: "RESPONSIBILITY",
        OR: [{ scope: "GLOBAL" }, { scope: "SESSION", sessionId }],
      },
    },
    include: { groupDefinition: true },
    orderBy: { label: "asc" },
  });
}

export async function getTask(id: string) {
  return prisma.task.findUnique({
    where: { id },
    include: {
      assignees: { include: { member: true } },
      checklistItems: { orderBy: { sortOrder: "asc" } },
      comments: { orderBy: { createdAt: "desc" } },
    },
  });
}

export async function createTask(data: {
  sessionId: string;
  title: string;
  description?: string;
  priority?: string;
  dueDate?: string;
  category?: string;
  responsibilityGroupValueId?: string;
}) {
  const task = await prisma.task.create({
    data: {
      sessionId: data.sessionId,
      title: data.title,
      description: data.description || null,
      priority: data.priority || null,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      category: data.category || null,
      responsibilityGroupValueId: data.responsibilityGroupValueId || null,
    },
  });
  revalidatePath("/tasks");
  return task;
}

export async function updateTask(
  id: string,
  data: {
    title?: string;
    description?: string | null;
    status?: TaskStatus;
    priority?: string | null;
    dueDate?: string | null;
    category?: string | null;
    responsibilityGroupValueId?: string | null;
  },
) {
  const updateData: Record<string, unknown> = {
    ...data,
    dueDate: data.dueDate !== undefined ? (data.dueDate ? new Date(data.dueDate) : null) : undefined,
  };

  if (data.status) {
    updateData.completedAt = data.status === "DONE" ? new Date() : null;
  }

  const task = await prisma.task.update({ where: { id }, data: updateData });
  revalidatePath("/tasks");
  revalidatePath(`/tasks/${id}`);
  return task;
}

export async function deleteTask(id: string) {
  await prisma.task.delete({ where: { id } });
  revalidatePath("/tasks");
}

export async function addAssignee(taskId: string, memberId: string) {
  await prisma.taskAssignee.create({ data: { taskId, memberId } });
  revalidatePath("/tasks");
  revalidatePath(`/tasks/${taskId}`);
}

export async function removeAssignee(taskId: string, memberId: string) {
  await prisma.taskAssignee.deleteMany({ where: { taskId, memberId } });
  revalidatePath("/tasks");
  revalidatePath(`/tasks/${taskId}`);
}

export async function addChecklistItem(taskId: string, label: string) {
  const maxOrder = await prisma.taskChecklistItem.aggregate({
    where: { taskId },
    _max: { sortOrder: true },
  });
  const item = await prisma.taskChecklistItem.create({
    data: { taskId, label, sortOrder: (maxOrder._max.sortOrder ?? 0) + 1 },
  });
  revalidatePath(`/tasks/${taskId}`);
  revalidatePath("/tasks");
  return item;
}

export async function toggleChecklistItem(id: string, taskId: string, isDone: boolean) {
  await prisma.taskChecklistItem.update({ where: { id }, data: { isDone } });
  revalidatePath(`/tasks/${taskId}`);
  revalidatePath("/tasks");
}

export async function updateChecklistItem(id: string, taskId: string, label: string) {
  await prisma.taskChecklistItem.update({ where: { id }, data: { label } });
  revalidatePath(`/tasks/${taskId}`);
}

export async function deleteChecklistItem(id: string, taskId: string) {
  await prisma.taskChecklistItem.delete({ where: { id } });
  revalidatePath(`/tasks/${taskId}`);
  revalidatePath("/tasks");
}

export async function addComment(taskId: string, note: string) {
  const comment = await prisma.taskComment.create({ data: { taskId, note } });
  revalidatePath(`/tasks/${taskId}`);
  return comment;
}
