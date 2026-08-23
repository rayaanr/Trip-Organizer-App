import { prisma } from "@/lib/prisma";

export type UnresolvedCharge = {
  memberId: string;
  memberName: string;
  costComponentId: string;
  componentName: string;
  reason: string;
};

function sameSet(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  const sa = new Set(a);
  return b.every((x) => sa.has(x));
}

export async function recomputeCharges(sessionId: string) {
  const [participants, components, assignments, sponsorships] = await Promise.all([
    prisma.memberSessionParticipation.findMany({
      where: { sessionId, status: "PARTICIPATING" },
      include: { member: true },
    }),
    prisma.costComponent.findMany({
      where: { sessionId },
      include: { dimensions: true, rates: { include: { keys: true } } },
    }),
    prisma.memberGroupAssignment.findMany({
      where: { sessionId },
      include: { groupValue: true },
    }),
    prisma.memberSponsorship.findMany({
      where: { sessionId },
      include: { coverage: true },
    }),
  ]);

  // memberId -> groupDefinitionId -> groupValueId
  const memberDimValues = new Map<string, Map<string, string>>();
  for (const a of assignments) {
    if (!memberDimValues.has(a.memberId)) memberDimValues.set(a.memberId, new Map());
    memberDimValues.get(a.memberId)!.set(a.groupValue.groupDefinitionId, a.groupValueId);
  }

  const sponsorshipByDependent = new Map<string, (typeof sponsorships)[number]>();
  for (const s of sponsorships) sponsorshipByDependent.set(s.dependentMemberId, s);

  const newCharges: {
    memberId: string;
    sessionId: string;
    costComponentId: string;
    amount: number;
    payerMemberId: string;
  }[] = [];
  const unresolved: UnresolvedCharge[] = [];

  for (const participation of participants) {
    const memberId = participation.memberId;
    const memberName = participation.member.fullName;
    const dimValues = memberDimValues.get(memberId) ?? new Map<string, string>();

    for (const component of components) {
      let rateAmount: number | null = null;

      if (component.dimensions.length === 0) {
        const flat = component.rates.find((r) => r.keys.length === 0);
        rateAmount = flat ? flat.amount : null;
        if (rateAmount === null) {
          unresolved.push({
            memberId,
            memberName,
            costComponentId: component.id,
            componentName: component.name,
            reason: "No flat rate configured for this component",
          });
          continue;
        }
      } else {
        const requiredValueIds: string[] = [];
        let missingAssignment = false;
        for (const dim of component.dimensions) {
          const valueId = dimValues.get(dim.groupDefinitionId);
          if (!valueId) {
            missingAssignment = true;
            break;
          }
          requiredValueIds.push(valueId);
        }
        if (missingAssignment) {
          unresolved.push({
            memberId,
            memberName,
            costComponentId: component.id,
            componentName: component.name,
            reason: "Missing a required group assignment for this component's pricing dimension",
          });
          continue;
        }
        const matchedRate = component.rates.find((r) =>
          sameSet(r.keys.map((k) => k.groupValueId), requiredValueIds),
        );
        if (!matchedRate) {
          unresolved.push({
            memberId,
            memberName,
            costComponentId: component.id,
            componentName: component.name,
            reason: "No rate configured for this member's group combination",
          });
          continue;
        }
        rateAmount = matchedRate.amount;
      }

      const sponsorship = sponsorshipByDependent.get(memberId);
      const coverage = sponsorship
        ? (sponsorship.coverage.find((c) => c.costComponentId === component.id) ??
          sponsorship.coverage.find((c) => c.costComponentId === null))
        : undefined;

      if (!sponsorship || !coverage) {
        newCharges.push({ memberId, sessionId, costComponentId: component.id, amount: rateAmount, payerMemberId: memberId });
      } else if (coverage.coverageType === "FULL") {
        newCharges.push({
          memberId,
          sessionId,
          costComponentId: component.id,
          amount: rateAmount,
          payerMemberId: sponsorship.sponsorMemberId,
        });
      } else {
        const covered = Math.min(coverage.amount ?? 0, rateAmount);
        const remainder = Math.max(rateAmount - covered, 0);
        if (covered > 0) {
          newCharges.push({
            memberId,
            sessionId,
            costComponentId: component.id,
            amount: covered,
            payerMemberId: sponsorship.sponsorMemberId,
          });
        }
        if (remainder > 0) {
          newCharges.push({ memberId, sessionId, costComponentId: component.id, amount: remainder, payerMemberId: memberId });
        }
      }
    }
  }

  await prisma.$transaction([
    prisma.memberCharge.deleteMany({ where: { sessionId } }),
    prisma.memberCharge.createMany({ data: newCharges }),
  ]);

  return { created: newCharges.length, unresolved };
}
