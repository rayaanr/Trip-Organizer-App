"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { updateSession } from "@/app/sessions/actions";
import type { SessionStatus } from "@/app/generated/prisma/client";

const STATUSES: SessionStatus[] = ["PLANNING", "ACTIVE", "CLOSED"];

export function StatusSelect({ sessionId, status }: { sessionId: string; status: SessionStatus }) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleChange(value: SessionStatus | null) {
    if (!value) return;
    startTransition(async () => {
      await updateSession(sessionId, { status: value });
      toast.success(`Status set to ${value}.`);
      router.refresh();
    });
  }

  return (
    <Select value={status} onValueChange={handleChange} disabled={isPending}>
      <SelectTrigger size="sm" className="w-[130px]">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {STATUSES.map((s) => (
          <SelectItem key={s} value={s}>
            {s}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
