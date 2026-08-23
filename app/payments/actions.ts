"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getMemberBalance as computeMemberBalance, getSessionBalances as computeSessionBalances } from "@/lib/balance";

export async function getMemberBalance(memberId: string, sessionId: string) {
  return computeMemberBalance(memberId, sessionId);
}

export async function getSessionBalances(sessionId: string) {
  return computeSessionBalances(sessionId);
}

export async function listPayments(sessionId: string, memberId?: string) {
  return prisma.paymentTransaction.findMany({
    where: { sessionId, memberId: memberId || undefined },
    include: { member: true },
    orderBy: { date: "desc" },
  });
}

export async function createPayment(data: {
  memberId: string;
  sessionId: string;
  amount: number;
  date: string;
  method?: string;
  note?: string;
}) {
  const payment = await prisma.paymentTransaction.create({
    data: {
      memberId: data.memberId,
      sessionId: data.sessionId,
      amount: data.amount,
      date: new Date(data.date),
      method: data.method || null,
      note: data.note || null,
    },
  });
  revalidatePath("/payments");
  revalidatePath("/members");
  return payment;
}

export async function updatePayment(
  id: string,
  data: { amount?: number; date?: string; method?: string | null; note?: string | null },
) {
  const payment = await prisma.paymentTransaction.update({
    where: { id },
    data: { ...data, date: data.date ? new Date(data.date) : undefined },
  });
  revalidatePath("/payments");
  revalidatePath("/members");
  return payment;
}

export async function deletePayment(id: string) {
  await prisma.paymentTransaction.delete({ where: { id } });
  revalidatePath("/payments");
  revalidatePath("/members");
}
