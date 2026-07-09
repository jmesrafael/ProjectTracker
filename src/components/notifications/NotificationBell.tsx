"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Bell, AlertTriangle, Clock } from "lucide-react";
import { useNotifications } from "./NotificationsProvider";

export function NotificationBell() {
  const { data } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const total = data.overdue.length + data.dueSoon.length;

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
      >
        <Bell className="h-5 w-5" />
        {total > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-medium text-white">
            {total}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-h-96 overflow-y-auto rounded-xl border border-neutral-200 bg-white shadow-lg">
          <div className="border-b border-neutral-100 px-4 py-2.5 text-sm font-medium text-neutral-700">
            Active warnings
          </div>
          {total === 0 && (
            <div className="px-4 py-6 text-center text-sm text-neutral-400">
              Nothing needs attention right now.
            </div>
          )}
          {data.overdue.map((t) => (
            <Link
              key={`overdue-${t.taskId}`}
              href={`/projects/${t.projectId}`}
              onClick={() => setOpen(false)}
              className="flex items-start gap-2.5 border-b border-neutral-50 px-4 py-2.5 text-sm hover:bg-neutral-50"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
              <div className="min-w-0">
                <div className="truncate font-medium text-neutral-800">{t.label}</div>
                <div className="truncate text-xs text-neutral-500">
                  {t.projectName} · overdue by {Math.abs(Number(t.daysLeft))} day
                  {Math.abs(Number(t.daysLeft)) === 1 ? "" : "s"}
                </div>
              </div>
            </Link>
          ))}
          {data.dueSoon.map((t) => (
            <Link
              key={`duesoon-${t.taskId}`}
              href={`/projects/${t.projectId}`}
              onClick={() => setOpen(false)}
              className="flex items-start gap-2.5 border-b border-neutral-50 px-4 py-2.5 text-sm hover:bg-neutral-50"
            >
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <div className="min-w-0">
                <div className="truncate font-medium text-neutral-800">{t.label}</div>
                <div className="truncate text-xs text-neutral-500">
                  {t.projectName} · due in {t.daysLeft} day{t.daysLeft === "1" ? "" : "s"}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
