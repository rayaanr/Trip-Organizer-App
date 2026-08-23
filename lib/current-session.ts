import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const COOKIE_NAME = "current_session_id";

export async function getCurrentSession() {
  const cookieStore = await cookies();
  const id = cookieStore.get(COOKIE_NAME)?.value;

  if (id) {
    const session = await prisma.session.findUnique({ where: { id } });
    if (session) return session;
  }

  return prisma.session.findFirst({
    where: { status: { in: ["PLANNING", "ACTIVE"] } },
    orderBy: { createdAt: "desc" },
  });
}

export async function setCurrentSessionCookie(id: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, id, { path: "/" });
}
