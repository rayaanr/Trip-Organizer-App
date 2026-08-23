"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import type { ParticipationStatus } from "@/app/generated/prisma/client";

export async function listMembers(sessionId: string) {
  return prisma.member.findMany({
    orderBy: { fullName: "asc" },
    include: {
      participations: { where: { sessionId } },
      groupAssignments: {
        where: { sessionId },
        include: { groupValue: { include: { groupDefinition: true } } },
      },
    },
  });
}

export async function getMember(id: string, sessionId: string) {
  return prisma.member.findUnique({
    where: { id },
    include: {
      participations: { where: { sessionId } },
      groupAssignments: {
        where: { sessionId },
        include: { groupValue: { include: { groupDefinition: true } } },
      },
    },
  });
}

export async function createMember(data: {
  fullName: string;
  nicNo?: string;
  dob?: string;
  phone?: string;
  pickupLocation?: string;
  notes?: string;
}) {
  const member = await prisma.member.create({
    data: {
      fullName: data.fullName,
      nicNo: data.nicNo || null,
      dob: data.dob ? new Date(data.dob) : null,
      phone: data.phone || null,
      pickupLocation: data.pickupLocation || null,
      notes: data.notes || null,
    },
  });
  revalidatePath("/members");
  return member;
}

export async function updateMember(
  id: string,
  data: {
    fullName?: string;
    nicNo?: string | null;
    dob?: string | null;
    phone?: string | null;
    pickupLocation?: string | null;
    notes?: string | null;
  },
) {
  const member = await prisma.member.update({
    where: { id },
    data: {
      ...data,
      dob: data.dob !== undefined ? (data.dob ? new Date(data.dob) : null) : undefined,
    },
  });
  revalidatePath("/members");
  return member;
}

export async function setParticipation(
  memberId: string,
  sessionId: string,
  status: ParticipationStatus,
) {
  await prisma.memberSessionParticipation.upsert({
    where: { memberId_sessionId: { memberId, sessionId } },
    create: { memberId, sessionId, status, decidedAt: new Date() },
    update: { status, decidedAt: new Date() },
  });
  revalidatePath("/members");
}

export async function bulkSetParticipation(
  memberIds: string[],
  sessionId: string,
  status: ParticipationStatus,
) {
  await prisma.$transaction(
    memberIds.map((memberId) =>
      prisma.memberSessionParticipation.upsert({
        where: { memberId_sessionId: { memberId, sessionId } },
        create: { memberId, sessionId, status, decidedAt: new Date() },
        update: { status, decidedAt: new Date() },
      }),
    ),
  );
  revalidatePath("/members");
}

export async function setPickupOverride(memberId: string, sessionId: string, pickupLocationOverride: string | null) {
  await prisma.memberSessionParticipation.upsert({
    where: { memberId_sessionId: { memberId, sessionId } },
    create: { memberId, sessionId, status: "TENTATIVE", pickupLocationOverride },
    update: { pickupLocationOverride },
  });
  revalidatePath("/members");
}

export async function assignGroup(
  memberId: string,
  sessionId: string,
  groupValueId: string,
  relationLabel?: string,
) {
  const assignment = await prisma.memberGroupAssignment.create({
    data: { memberId, sessionId, groupValueId, relationLabel: relationLabel || null },
  });
  revalidatePath("/members");
  return assignment;
}

export async function removeGroupAssignment(assignmentId: string) {
  await prisma.memberGroupAssignment.delete({ where: { id: assignmentId } });
  revalidatePath("/members");
}

export async function bulkAssignGroup(memberIds: string[], sessionId: string, groupValueId: string) {
  const existing = await prisma.memberGroupAssignment.findMany({
    where: { memberId: { in: memberIds }, sessionId, groupValueId },
    select: { memberId: true },
  });
  const already = new Set(existing.map((e) => e.memberId));
  const toCreate = memberIds.filter((id) => !already.has(id));
  await prisma.memberGroupAssignment.createMany({
    data: toCreate.map((memberId) => ({ memberId, sessionId, groupValueId })),
  });
  revalidatePath("/members");
}

/**
 * Suggests a pickup location by looking at other members already sharing the
 * same ROOT_STRUCTURAL group value in this session.
 */
export async function suggestPickupLocation(rootGroupValueId: string, sessionId: string, excludeMemberId?: string) {
  const assignments = await prisma.memberGroupAssignment.findMany({
    where: {
      groupValueId: rootGroupValueId,
      sessionId,
      memberId: excludeMemberId ? { not: excludeMemberId } : undefined,
    },
    include: { member: true },
  });

  for (const a of assignments) {
    const override = await prisma.memberSessionParticipation.findUnique({
      where: { memberId_sessionId: { memberId: a.memberId, sessionId } },
    });
    const location = override?.pickupLocationOverride || a.member.pickupLocation;
    if (location) return location;
  }
  return null;
}

export async function listRootGroupValues() {
  const defs = await prisma.groupDefinition.findMany({
    where: { kind: "ROOT_STRUCTURAL", scope: "GLOBAL" },
    include: { values: { orderBy: { sortOrder: "asc" } } },
    orderBy: { name: "asc" },
  });
  return defs;
}

export async function listAssignableGroupValues(sessionId: string) {
  const defs = await prisma.groupDefinition.findMany({
    where: { OR: [{ scope: "GLOBAL" }, { scope: "SESSION", sessionId }] },
    include: { values: { orderBy: { sortOrder: "asc" } } },
    orderBy: { name: "asc" },
  });
  return defs;
}
