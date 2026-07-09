"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, FolderKanban, Pin, Menu, X, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { NotificationBell } from "@/components/notifications/NotificationBell";

type PinnedProject = { id: string; name: string };

export function Sidebar({ pinnedProjects }: { pinnedProjects: PinnedProject[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/projects", label: "Projects", icon: FolderKanban },
  ];

  const content = (
    <div className="flex h-full flex-col bg-neutral-900 text-neutral-300">
      <div className="flex items-center gap-2 px-5 py-5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-sm font-semibold text-white">
          PT
        </div>
        <span className="text-sm font-semibold text-white">Project Tracker</span>
      </div>

      <nav className="flex flex-col gap-0.5 px-3">
        {navItems.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
                active
                  ? "bg-white/10 text-white"
                  : "text-neutral-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {pinnedProjects.length > 0 && (
        <div className="mt-6 px-3">
          <div className="flex items-center gap-1.5 px-3 pb-2 text-xs font-medium uppercase tracking-wide text-neutral-500">
            <Pin className="h-3 w-3" /> Pinned
          </div>
          <div className="flex flex-col gap-0.5">
            {pinnedProjects.map((p) => {
              const active = pathname === `/projects/${p.id}`;
              return (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  onClick={() => setMobileOpen(false)}
                  className={`truncate rounded-lg px-3 py-1.5 text-sm transition ${
                    active
                      ? "bg-white/10 text-white"
                      : "text-neutral-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {p.name}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-auto px-3 pb-5">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-neutral-400 transition hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Log out this device
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="hidden md:block md:w-60 md:shrink-0">
        <div className="fixed h-screen w-60">{content}</div>
      </div>

      <div className="flex items-center justify-between border-b border-neutral-200 bg-white px-4 py-3 md:hidden">
        <div className="flex items-center gap-3">
          <button onClick={() => setMobileOpen(true)} className="text-neutral-600">
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold text-neutral-900">Project Tracker</span>
        </div>
        <NotificationBell />
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64">
            {content}
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-5 text-neutral-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
