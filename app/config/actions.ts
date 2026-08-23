"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { recomputeCharges as runRecompute } from "@/lib/pricing-engine";
import type { AppliesPer } from "@/app/generated/prisma/client";

export async function listCostComponents(sessionId: string) {
  return prisma.costComponent.findMany({
    where: { sessionId },
    include: {
      dimensions: { include: { groupDefinition: { include: { values: { orderBy: { sortOrder: "asc" } } } } }, orderBy: { order: "asc" } },
      rates: { include: { keys: true } },
    },
    orderBy: { name: "asc" },
  });
}

export async function listAssignableGroupDefinitions(sessionId: string) {
  return prisma.groupDefinition.findMany({
    where: { OR: [{ scope: "GLOBAL" }, { scope: "SESSION", sessionId }] },
    include: { values: { orderBy: { sortOrder: "asc" } } },
    orderBy: { name: "asc" },
  });
}

export async function createCostComponent(data: {
  sessionId: string;
  name: string;
  mandatory: boolean;
  appliesPer: AppliesPer;
  notes?: string;
}) {
  const component = await prisma.costComponent.create({
    data: {
      sessionId: data.sessionId,
      name: data.name,
      mandatory: data.mandatory,
      appliesPer: data.appliesPer,
      notes: data.notes || null,
    },
  });
  revalidatePath("/config");
  return component;
}

export async function updateCostComponent(
  id: string,
  data: { name?: string; mandatory?: boolean; appliesPer?: AppliesPer; notes?: string | null },
) {
  const component = await prisma.costComponent.update({ where: { id }, data });
  revalidatePath("/config");
  return component;
}

export async function deleteCostComponent(id: string) {
  const chargeCount = await prisma.memberCharge.count({ where: { costComponentId: id } });
  if (chargeCount > 0) {
    return {
      ok: false as const,
      error: `Can't delete — ${chargeCount} charge(s) already computed from this component. Recalculate after removing it, or clear charges first.`,
    };
  }
  await prisma.costComponent.delete({ where: { id } });
  revalidatePath("/config");
  return { ok: true as const };
}

export async function setDimensions(costComponentId: string, groupDefinitionIds: string[]) {
  const existingRateCount = await prisma.costComponentRate.count({ where: { costComponentId } });

  await prisma.$transaction([
    prisma.costComponentRate.deleteMany({ where: { costComponentId } }),
    prisma.costComponentDimension.deleteMany({ where: { costComponentId } }),
    prisma.costComponentDimension.createMany({
      data: groupDefinitionIds.map((groupDefinitionId, order) => ({
        costComponentId,
        groupDefinitionId,
        order,
      })),
    }),
  ]);
  revalidatePath("/config");
  return { ratesCleared: existingRateCount > 0 };
}

export async function saveRates(
  costComponentId: string,
  entries: { groupValueIds: string[]; amount: number }[],
) {
  await prisma.$transaction(async (tx) => {
    await tx.costComponentRate.deleteMany({ where: { costComponentId } });
    for (const entry of entries) {
      if (Number.isNaN(entry.amount)) continue;
      await tx.costComponentRate.create({
        data: {
          costComponentId,
          amount: entry.amount,
          keys: { create: entry.groupValueIds.map((groupValueId) => ({ groupValueId })) },
        },
      });
    }
  });
  revalidatePath("/config");
}

export async function recomputeCharges(sessionId: string) {
  const result = await runRecompute(sessionId);
  revalidatePath("/config");
  revalidatePath("/members");
  return result;
}

export async function listMemberCharges(memberId: string, sessionId: string) {
  return prisma.memberCharge.findMany({
    where: { memberId, sessionId },
    include: { costComponent: true, payer: true },
    orderBy: { computedAt: "desc" },
  });
}
