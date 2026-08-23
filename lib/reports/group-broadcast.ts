import { prisma } from "@/lib/prisma";

export async function buildGroupBroadcastData(groupValueId: string, sessionId: string) {
  const [groupValue, session, assignments] = await Promise.all([
    prisma.groupValue.findUniqueOrThrow({
      where: { id: groupValueId },
      include: { groupDefinition: true },
    }),
    prisma.session.findUniqueOrThrow({ where: { id: sessionId } }),
    prisma.memberGroupAssignment.findMany({
      where: { groupValueId, sessionId },
      include: { member: { include: { participations: { where: { sessionId } } } } },
    }),
  ]);

  let responsibility: { title: string; description: string | null; status: string } | null = null;
  if (groupValue.groupDefinition.kind === "RESPONSIBILITY") {
    const task = await prisma.task.findFirst({
      where: { sessionId, category: groupValue.label },
    });
    if (task) {
      responsibility = { title: task.title, description: task.description, status: task.status };
    }
  }

  return {
    session,
    groupDefinitionName: groupValue.groupDefinition.name,
    groupValueLabel: groupValue.label,
    members: assignments.map((a) => ({
      fullName: a.member.fullName,
      relationLabel: a.relationLabel,
      pickupLocation: a.member.participations[0]?.pickupLocationOverride ?? a.member.pickupLocation,
    })),
    responsibility,
  };
}

export type GroupBroadcastData = Awaited<ReturnType<typeof buildGroupBroadcastData>>;
