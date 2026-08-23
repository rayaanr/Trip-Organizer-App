"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import type { GroupKind } from "@/app/generated/prisma/client";

export async function listGroupDefinitions() {
  return prisma.groupDefinition.findMany({
    where: { scope: "GLOBAL" },
    include: { values: { orderBy: { sortOrder: "asc" } } },
    orderBy: { name: "asc" },
  });
}

export async function createGroupDefinition(data: {
  name: string;
  kind: GroupKind;
  description?: string;
}) {
  const def = await prisma.groupDefinition.create({
    data: {
      name: data.name,
      kind: data.kind,
      description: data.description || null,
      scope: "GLOBAL",
    },
  });
  revalidatePath("/groups");
  return def;
}

export async function updateGroupDefinition(
  id: string,
  data: { name?: string; kind?: GroupKind; description?: string | null },
) {
  const def = await prisma.groupDefinition.update({ where: { id }, data });
  revalidatePath("/groups");
  return def;
}

export async function deleteGroupDefinition(id: string) {
  const valueCount = await prisma.groupValue.count({ where: { groupDefinitionId: id } });
  if (valueCount > 0) {
    return {
      ok: false as const,
      error: `Can't delete this group — it still has ${valueCount} value${valueCount === 1 ? "" : "s"}. Delete those first.`,
    };
  }
  await prisma.groupDefinition.delete({ where: { id } });
  revalidatePath("/groups");
  return { ok: true as const };
}

export async function createGroupValue(data: {
  groupDefinitionId: string;
  label: string;
  sortOrder?: number;
}) {
  const maxOrder = await prisma.groupValue.aggregate({
    where: { groupDefinitionId: data.groupDefinitionId },
    _max: { sortOrder: true },
  });
  const value = await prisma.groupValue.create({
    data: {
      groupDefinitionId: data.groupDefinitionId,
      label: data.label,
      sortOrder: data.sortOrder ?? (maxOrder._max.sortOrder ?? 0) + 1,
    },
  });
  revalidatePath("/groups");
  return value;
}

export async function updateGroupValue(id: string, data: { label?: string; sortOrder?: number }) {
  const value = await prisma.groupValue.update({ where: { id }, data });
  revalidatePath("/groups");
  return value;
}

export async function deleteGroupValue(id: string) {
  const assignmentCount = await prisma.memberGroupAssignment.count({ where: { groupValueId: id } });
  const rateKeyCount = await prisma.costComponentRateKey.count({ where: { groupValueId: id } });
  if (assignmentCount > 0 || rateKeyCount > 0) {
    return {
      ok: false as const,
      error: "Can't delete this value — it's already in use by a member assignment or a cost rate.",
    };
  }
  await prisma.groupValue.delete({ where: { id } });
  revalidatePath("/groups");
  return { ok: true as const };
}

export async function reorderGroupValues(items: { id: string; sortOrder: number }[]) {
  await prisma.$transaction(
    items.map((item) =>
      prisma.groupValue.update({ where: { id: item.id }, data: { sortOrder: item.sortOrder } }),
    ),
  );
  revalidatePath("/groups");
}
