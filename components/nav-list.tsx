"use client";

import Link from "next/link";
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
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, enabled: false },
  { href: "/sessions", label: "Sessions", icon: CalendarRange, enabled: true },
  { href: "/members", label: "Members", icon: Users, enabled: false },
  { href: "/groups", label: "Groups", icon: Tags, enabled: true },
  { href: "/config", label: "Config", icon: SlidersHorizontal, enabled: false },
  { href: "/payments", label: "Payments", icon: Wallet, enabled: false },
  { href: "/tasks", label: "Tasks", icon: ListChecks, enabled: false },
  { href: "/reports", label: "Reports", icon: FileText, enabled: false },
];

export function NavList() {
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
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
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
