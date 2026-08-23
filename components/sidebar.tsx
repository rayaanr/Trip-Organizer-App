import { listSessions } from "@/app/sessions/actions";
import { getCurrentSession } from "@/lib/current-session";
import { SessionSwitcher } from "@/components/session-switcher";
import { MobileNavTrigger } from "@/components/mobile-nav";
import { NavList } from "@/components/nav-list";

export async function Sidebar() {
  const [sessions, currentSession] = await Promise.all([listSessions(), getCurrentSession()]);
  const sessionOptions = sessions.map((s) => ({ id: s.id, name: s.name, year: s.year, status: s.status }));
  const currentSessionId = currentSession?.id ?? null;

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden h-full w-64 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground md:flex">
        <div className="border-b p-3">
          <SessionSwitcher sessions={sessionOptions} currentSessionId={currentSessionId} />
        </div>
        <NavList />
      </aside>

      {/* Mobile top bar */}
      <header className="flex h-14 shrink-0 items-center gap-3 border-b bg-sidebar px-3 text-sidebar-foreground md:hidden">
        <MobileNavTrigger sessions={sessionOptions} currentSessionId={currentSessionId} />
        <span className="text-sm font-medium">Tour Planner</span>
      </header>
    </>
  );
}
