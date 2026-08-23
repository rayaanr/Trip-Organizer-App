"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import type { CoverageType } from "@/app/generated/prisma/client";

export async function listSponsorshipsForSession(sessionId: string) {
  return prisma.memberSponsorship.findMany({
    where: { sessionId },
    include: {
      dependent: true,
      sponsor: true,
      coverage: { include: { costComponent: true } },
    },
  });
}

export async function listCostComponentsForSession(sessionId: string) {
  return prisma.costComponent.findMany({ where: { sessionId }, orderBy: { name: "asc" } });
}

export async function createSponsorship(data: {
  sessionId: string;
  dependentMemberId: string;
  sponsorMemberId: string;
  relationshipNote?: string;
  coversCustodial?: boolean;
}) {
  if (data.dependentMemberId === data.sponsorMemberId) {
    return { ok: false as const, error: "A member can't sponsor themselves." };
  }

  const [dependentParticipation, sponsorParticipation, cycle] = await Promise.all([
    prisma.memberSessionParticipation.findUnique({
      where: { memberId_sessionId: { memberId: data.dependentMemberId, sessionId: data.sessionId } },
    }),
    prisma.memberSessionParticipation.findUnique({
      where: { memberId_sessionId: { memberId: data.sponsorMemberId, sessionId: data.sessionId } },
    }),
    prisma.memberSponsorship.findFirst({
      where: {
        sessionId: data.sessionId,
        dependentMemberId: data.sponsorMemberId,
        sponsorMemberId: data.dependentMemberId,
      },
    }),
  ]);

  if (dependentParticipation?.status !== "PARTICIPATING" || sponsorParticipation?.status !== "PARTICIPATING") {
    return { ok: false as const, error: "Both members must be marked PARTICIPATING for this session." };
  }
  if (cycle) {
    return { ok: false as const, error: "This would create a sponsorship cycle — the sponsor is already this member's dependent." };
  }

  const sponsorship = await prisma.memberSponsorship.create({
    data: {
      sessionId: data.sessionId,
      dependentMemberId: data.dependentMemberId,
      sponsorMemberId: data.sponsorMemberId,
      relationshipNote: data.relationshipNote || null,
      coversCustodial: data.coversCustodial ?? false,
    },
  });
  revalidatePath("/members");
  return { ok: true as const, sponsorship };
}

export async function updateSponsorship(
  id: string,
  data: { relationshipNote?: string | null; coversCustodial?: boolean; notes?: string | null },
) {
  const sponsorship = await prisma.memberSponsorship.update({ where: { id }, data });
  revalidatePath("/members");
  return sponsorship;
}

export async function deleteSponsorship(id: string) {
  await prisma.memberSponsorship.delete({ where: { id } });
  revalidatePath("/members");
}

export async function addCoverage(data: {
  sponsorshipId: string;
  costComponentId: string | null;
  coverageType: CoverageType;
  amount?: number;
}) {
  const coverage = await prisma.sponsorshipCoverage.create({
    data: {
      sponsorshipId: data.sponsorshipId,
      costComponentId: data.costComponentId,
      coverageType: data.coverageType,
      amount: data.coverageType === "PARTIAL" ? data.amount ?? null : null,
    },
  });
  revalidatePath("/members");
  return coverage;
}

export async function deleteCoverage(id: string) {
  await prisma.sponsorshipCoverage.delete({ where: { id } });
  revalidatePath("/members");
}
