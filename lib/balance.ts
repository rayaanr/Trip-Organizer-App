import { prisma } from "@/lib/prisma";

export async function getMemberBalance(memberId: string, sessionId: string) {
  const [chargesAsPayer, payments] = await Promise.all([
    prisma.memberCharge.aggregate({
      where: { sessionId, payerMemberId: memberId },
      _sum: { amount: true },
    }),
    prisma.paymentTransaction.aggregate({
      where: { sessionId, memberId },
      _sum: { amount: true },
    }),
  ]);
  const totalCharged = chargesAsPayer._sum.amount ?? 0;
  const totalPaid = payments._sum.amount ?? 0;
  return { totalCharged, totalPaid, balance: totalCharged - totalPaid };
}

export async function getSessionBalances(sessionId: string) {
  const [participants, chargesByPayer, paymentsByMember] = await Promise.all([
    prisma.memberSessionParticipation.findMany({
      where: { sessionId, status: "PARTICIPATING" },
      include: { member: true },
    }),
    prisma.memberCharge.groupBy({
      by: ["payerMemberId"],
      where: { sessionId },
      _sum: { amount: true },
    }),
    prisma.paymentTransaction.groupBy({
      by: ["memberId"],
      where: { sessionId },
      _sum: { amount: true },
    }),
  ]);

  const chargedMap = new Map<string, number>();
  for (const row of chargesByPayer) {
    if (!row.payerMemberId) continue;
    chargedMap.set(row.payerMemberId, row._sum.amount ?? 0);
  }
  const paidMap = new Map<string, number>();
  for (const row of paymentsByMember) {
    paidMap.set(row.memberId, row._sum.amount ?? 0);
  }

  return participants
    .map((p) => {
      const totalCharged = chargedMap.get(p.memberId) ?? 0;
      const totalPaid = paidMap.get(p.memberId) ?? 0;
      return {
        memberId: p.memberId,
        memberName: p.member.fullName,
        totalCharged,
        totalPaid,
        balance: totalCharged - totalPaid,
      };
    })
    .sort((a, b) => a.memberName.localeCompare(b.memberName));
}
