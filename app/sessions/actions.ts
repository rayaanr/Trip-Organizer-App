"use server";

import { prisma } from "@/lib/prisma";
import { setCurrentSessionCookie } from "@/lib/current-session";
import { revalidatePath } from "next/cache";
import type { SessionStatus } from "@/app/generated/prisma/client";

export async function listSessions() {
  return prisma.session.findMany({ orderBy: [{ year: "desc" }, { createdAt: "desc" }] });
}

export async function getSession(id: string) {
  return prisma.session.findUnique({ where: { id } });
}

export async function createSession(data: {
  name: string;
  year: number;
  startDate?: string;
  endDate?: string;
  location?: string;
  paymentDueDate?: string;
  notes?: string;
}) {
  const session = await prisma.session.create({
    data: {
      name: data.name,
      year: data.year,
      startDate: data.startDate ? new Date(data.startDate) : null,
      endDate: data.endDate ? new Date(data.endDate) : null,
      location: data.location || null,
      paymentDueDate: data.paymentDueDate ? new Date(data.paymentDueDate) : null,
      notes: data.notes || null,
    },
  });
  revalidatePath("/sessions");
  return session;
}

export async function updateSession(
  id: string,
  data: {
    name?: string;
    year?: number;
    startDate?: string | null;
    endDate?: string | null;
    location?: string | null;
    paymentDueDate?: string | null;
    notes?: string | null;
    status?: SessionStatus;
  },
) {
  const session = await prisma.session.update({
    where: { id },
    data: {
      ...data,
      startDate: data.startDate !== undefined ? (data.startDate ? new Date(data.startDate) : null) : undefined,
      endDate: data.endDate !== undefined ? (data.endDate ? new Date(data.endDate) : null) : undefined,
      paymentDueDate:
        data.paymentDueDate !== undefined ? (data.paymentDueDate ? new Date(data.paymentDueDate) : null) : undefined,
    },
  });
  revalidatePath("/sessions");
  return session;
}

export async function switchSession(id: string) {
  await setCurrentSessionCookie(id);
  revalidatePath("/", "layout");
}
