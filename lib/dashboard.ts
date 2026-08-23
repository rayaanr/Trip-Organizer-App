import { prisma } from "@/lib/prisma";
import { getSessionBalances } from "@/lib/balance";
import type { ParticipationStatus, TaskStatus } from "@/app/generated/prisma/client";

export async function buildDashboard(sessionId: string) {
  const [
    totalMembersInRoster,
    participations,
    sessionBalances,
    activeSponsorshipCount,
    tasks,
    groupAssignments,
    sessionRow,
  ] = await Promise.all([
    prisma.member.count(),
    prisma.memberSessionParticipation.findMany({ where: { sessionId } }),
    getSessionBalances(sessionId),
    prisma.memberSponsorship.count({ where: { sessionId } }),
    prisma.task.findMany({ where: { sessionId }, include: { assignees: true } }),
    prisma.memberGroupAssignment.findMany({
      where: {
        sessionId,
        member: { participations: { some: { sessionId, status: "PARTICIPATING" } } },
      },
      include: { groupValue: { include: { groupDefinition: true } } },
    }),
    prisma.session.findUniqueOrThrow({ where: { id: sessionId }, select: { paymentDueDate: true } }),
  ]);

  // --- Participation ---
  const statusCounts: Record<ParticipationStatus, number> = {
    PARTICIPATING: 0,
    NOT_PARTICIPATING: 0,
    TENTATIVE: 0,
    WAITLISTED: 0,
  };
  for (const p of participations) statusCounts[p.status]++;

  // --- Financial ---
  const totalCharged = sessionBalances.reduce((s, b) => s + b.totalCharged, 0);
  const totalCollected = sessionBalances.reduce((s, b) => s + b.totalPaid, 0);
  const outstandingMembers = sessionBalances.filter((b) => b.balance > 0);
  const isPastDue = !!sessionRow.paymentDueDate && sessionRow.paymentDueDate.getTime() < Date.now();
  const overdueBalanceCount = isPastDue ? outstandingMembers.length : 0;

  // --- Tasks ---
  const taskStatusCounts: Record<TaskStatus, number> = {
    NOT_STARTED: 0,
    IN_PROGRESS: 0,
    DONE: 0,
    BLOCKED: 0,
  };
  for (const t of tasks) taskStatusCounts[t.status]++;
  const now = new Date();
  const overdueTasks = tasks.filter((t) => t.dueDate && t.status !== "DONE" && new Date(t.dueDate) < now);
  const unassignedTasks = tasks.filter((t) => t.assignees.length === 0);

  // --- Group breakdown (ROOT_STRUCTURAL and TAG groups, participating members only) ---
  const groupCounts = new Map<
    string,
    { definitionName: string; valueId: string; valueLabel: string; count: number }
  >();
  for (const a of groupAssignments) {
    if (a.groupValue.groupDefinition.kind !== "ROOT_STRUCTURAL" && a.groupValue.groupDefinition.kind !== "TAG") continue;
    const key = a.groupValueId;
    const existing = groupCounts.get(key);
    if (existing) existing.count++;
    else
      groupCounts.set(key, {
        definitionName: a.groupValue.groupDefinition.name,
        valueId: a.groupValueId,
        valueLabel: a.groupValue.label,
        count: 1,
      });
  }

  return {
    participation: {
      totalInRoster: totalMembersInRoster,
      participating: statusCounts.PARTICIPATING,
      byStatus: statusCounts,
    },
    financial: {
      totalCharged,
      totalCollected,
      totalOutstanding: totalCharged - totalCollected,
      outstandingCount: outstandingMembers.length,
      overdueBalanceCount,
      paymentDueDate: sessionRow.paymentDueDate,
      activeSponsorshipCount,
    },
    tasks: {
      total: tasks.length,
      done: taskStatusCounts.DONE,
      completion: tasks.length === 0 ? 0 : Math.round((taskStatusCounts.DONE / tasks.length) * 100),
      byStatus: taskStatusCounts,
      overdueCount: overdueTasks.length,
      unassignedCount: unassignedTasks.length,
    },
    groups: Array.from(groupCounts.values()).sort(
      (a, b) => a.definitionName.localeCompare(b.definitionName) || b.count - a.count,
    ),
  };
}

export type DashboardData = Awaited<ReturnType<typeof buildDashboard>>;
