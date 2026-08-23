import { prisma } from "@/lib/prisma";
import { getMemberBalance } from "@/lib/balance";

export async function buildMemberSummaryData(memberId: string, sessionId: string) {
  const [member, session, charges, payments, groupAssignments, taskAssignments, balance] = await Promise.all([
    prisma.member.findUniqueOrThrow({ where: { id: memberId } }),
    prisma.session.findUniqueOrThrow({ where: { id: sessionId } }),
    prisma.memberCharge.findMany({
      where: { memberId, sessionId },
      include: { costComponent: true, payer: true },
    }),
    prisma.paymentTransaction.findMany({ where: { memberId, sessionId }, orderBy: { date: "desc" } }),
    prisma.memberGroupAssignment.findMany({
      where: { memberId, sessionId },
      include: { groupValue: { include: { groupDefinition: true } } },
    }),
    prisma.taskAssignee.findMany({
      where: { memberId, task: { sessionId } },
      include: { task: true },
    }),
    getMemberBalance(memberId, sessionId),
  ]);

  return {
    member,
    session,
    charges: charges.map((c) => ({
      componentName: c.costComponent.name,
      amount: c.amount,
      coveredBySponsor: c.payerMemberId !== null && c.payerMemberId !== memberId,
      payerName: c.payer?.fullName ?? null,
    })),
    payments: payments.map((p) => ({ date: p.date, amount: p.amount, method: p.method, note: p.note })),
    groupMemberships: groupAssignments.map((a) => ({
      definitionName: a.groupValue.groupDefinition.name,
      valueLabel: a.groupValue.label,
      relationLabel: a.relationLabel,
    })),
    taskAssignments: taskAssignments.map((a) => ({
      title: a.task.title,
      status: a.task.status,
      category: a.task.category,
    })),
    balance,
  };
}

export type MemberSummaryData = Awaited<ReturnType<typeof buildMemberSummaryData>>;
