"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Users,
  Tags,
  SlidersHorizontal,
  Wallet,
  ListChecks,
  FileText,
  CalendarRange,
} from "lucide-react";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, enabled: true },
  { href: "/sessions", label: "Sessions", icon: CalendarRange, enabled: true },
  { href: "/members", label: "Members", icon: Users, enabled: true },
  { href: "/groups", label: "Groups", icon: Tags, enabled: true },
  { href: "/config", label: "Config", icon: SlidersHorizontal, enabled: true },
  { href: "/payments", label: "Payments", icon: Wallet, enabled: true },
  { href: "/tasks", label: "Tasks", icon: ListChecks, enabled: true },
  { href: "/reports", label: "Reports", icon: FileText, enabled: true },
];

export function NavList() {
  const pathname = usePathname();

  return (
    <nav className="flex-1 space-y-1 p-3">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        if (!item.enabled) {
          return (
            <div
              key={item.href}
              className="flex cursor-not-allowed items-center gap-2 rounded-md px-3 py-2 text-sm text-sidebar-foreground/40"
              title="Coming in a later phase"
            >
              <Icon className="size-4" />
              {item.label}
            </div>
          );
        }
        const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              isActive && "bg-sidebar-accent text-sidebar-accent-foreground",
            )}
          >
            <Icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
