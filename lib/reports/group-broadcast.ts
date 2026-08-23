import { prisma } from "@/lib/prisma";

export async function buildGroupBroadcastData(groupValueId: string, sessionId: string) {
  const [groupValue, session, assignments, tasks] = await Promise.all([
    prisma.groupValue.findUniqueOrThrow({
      where: { id: groupValueId },
      include: { groupDefinition: true },
    }),
    prisma.session.findUniqueOrThrow({ where: { id: sessionId } }),
    prisma.memberGroupAssignment.findMany({
      where: { groupValueId, sessionId },
      include: { member: { include: { participations: { where: { sessionId } } } } },
    }),
    prisma.task.findMany({
      where: { sessionId, responsibilityGroupValueId: groupValueId },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return {
    session,
    groupDefinitionName: groupValue.groupDefinition.name,
    groupValueLabel: groupValue.label,
    members: assignments.map((a) => ({
      fullName: a.member.fullName,
      relationLabel: a.relationLabel,
      pickupLocation: a.member.participations[0]?.pickupLocationOverride ?? a.member.pickupLocation,
    })),
    responsibilities: tasks.map((t) => ({ title: t.title, description: t.description, status: t.status })),
  };
}

export type GroupBroadcastData = Awaited<ReturnType<typeof buildGroupBroadcastData>>;
