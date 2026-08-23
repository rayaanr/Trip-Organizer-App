"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import type { MappedMember, ImportFieldKey } from "@/lib/import-fields";

export async function listImportTemplates() {
  return prisma.importTemplate.findMany({ orderBy: { createdAt: "desc" } });
}

export async function saveImportTemplate(name: string, columnMapping: Partial<Record<ImportFieldKey, string>>) {
  const template = await prisma.importTemplate.create({
    data: { name, columnMapping: JSON.stringify(columnMapping) },
  });
  revalidatePath("/members/import");
  return template;
}

export type RowValidation = {
  rowIndex: number;
  errors: string[];
  duplicateOfMemberId: string | null;
};

function parseDob(dob?: string): Date | null {
  if (!dob) return null;
  const d = new Date(dob);
  return Number.isNaN(d.getTime()) ? null : d;
}

export async function validateImportRows(rows: MappedMember[]): Promise<RowValidation[]> {
  const existing = await prisma.member.findMany({
    select: { id: true, fullName: true, nicNo: true, dob: true },
  });

  const seenInBatch = new Map<string, number>();

  return rows.map((row) => {
    const errors: string[] = [];
    let duplicateOfMemberId: string | null = null;

    if (!row.fullName) errors.push("Missing full name");
    if (row.dob && !parseDob(row.dob)) errors.push("Unrecognized date format");

    const dob = parseDob(row.dob);
    const byNic = row.nicNo ? existing.find((m) => m.nicNo && m.nicNo === row.nicNo) : undefined;
    const byNameDob = dob
      ? existing.find(
          (m) => m.fullName.toLowerCase() === row.fullName.toLowerCase() && m.dob?.getTime() === dob.getTime(),
        )
      : undefined;
    const dbMatch = byNic ?? byNameDob;
    if (dbMatch) {
      duplicateOfMemberId = dbMatch.id;
      errors.push("Duplicate of existing member");
    }

    const batchKey = row.nicNo || `${row.fullName.toLowerCase()}|${row.dob ?? ""}`;
    if (!dbMatch && seenInBatch.has(batchKey)) {
      errors.push("Duplicate within this file");
    }
    seenInBatch.set(batchKey, row.rowIndex);

    return { rowIndex: row.rowIndex, errors, duplicateOfMemberId };
  });
}

export async function commitImport(
  rows: MappedMember[],
  rootGroupDefinitionId: string | null,
  sessionId: string | null,
) {
  let created = 0;

  for (const row of rows) {
    if (!row.fullName) continue;

    const member = await prisma.member.create({
      data: {
        fullName: row.fullName,
        nicNo: row.nicNo || null,
        dob: parseDob(row.dob),
        phone: row.phone || null,
        pickupLocation: row.pickupLocation || null,
        notes: row.notes || null,
      },
    });
    created++;

    if (row.rootGroupLabel && rootGroupDefinitionId && sessionId) {
      let groupValue = await prisma.groupValue.findFirst({
        where: {
          groupDefinitionId: rootGroupDefinitionId,
          label: { equals: row.rootGroupLabel },
        },
      });
      if (!groupValue) {
        const maxOrder = await prisma.groupValue.aggregate({
          where: { groupDefinitionId: rootGroupDefinitionId },
          _max: { sortOrder: true },
        });
        groupValue = await prisma.groupValue.create({
          data: {
            groupDefinitionId: rootGroupDefinitionId,
            label: row.rootGroupLabel,
            sortOrder: (maxOrder._max.sortOrder ?? 0) + 1,
          },
        });
      }
      await prisma.memberGroupAssignment.create({
        data: {
          memberId: member.id,
          sessionId,
          groupValueId: groupValue.id,
          relationLabel: row.relationLabel || null,
        },
      });
    }
  }

  revalidatePath("/members");
  return { created };
}
