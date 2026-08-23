"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { SessionSwitcher } from "@/components/session-switcher";
import { NavList } from "@/components/nav-list";

type SessionOption = { id: string; name: string; year: number; status: string };

export function MobileNavTrigger({
  sessions,
  currentSessionId,
}: {
  sessions: SessionOption[];
  currentSessionId: string | null;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="ghost" size="icon">
            <Menu className="size-5" />
          </Button>
        }
      />
      <SheetContent side="left" className="w-64 bg-sidebar p-0 text-sidebar-foreground">
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <div className="border-b p-3">
          <SessionSwitcher sessions={sessions} currentSessionId={currentSessionId} />
        </div>
        <div onClick={() => setOpen(false)}>
          <NavList />
        </div>
      </SheetContent>
    </Sheet>
  );
}
