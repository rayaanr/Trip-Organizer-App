"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ChevronsUpDown } from "lucide-react";
import { switchSession } from "@/app/sessions/actions";

type SessionOption = { id: string; name: string; year: number; status: string };

export function SessionSwitcher({
  sessions,
  currentSessionId,
}: {
  sessions: SessionOption[];
  currentSessionId: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const current = sessions.find((s) => s.id === currentSessionId);

  function handleSelect(id: string) {
    startTransition(async () => {
      await switchSession(id);
      router.refresh();
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="outline" className="w-full justify-between" disabled={isPending}>
            <span className="truncate">
              {current ? `${current.name} (${current.year})` : "No session selected"}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          </Button>
        }
      />
      <DropdownMenuContent align="start" className="w-56">
        {sessions.length === 0 && (
          <div className="px-2 py-1.5 text-sm text-muted-foreground">No sessions yet</div>
        )}
        {sessions.map((s) => (
          <DropdownMenuItem key={s.id} onSelect={() => handleSelect(s.id)}>
            {s.name} ({s.year}) — {s.status}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
