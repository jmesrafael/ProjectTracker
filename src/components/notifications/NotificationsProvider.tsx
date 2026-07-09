"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import type { NotificationsPayload } from "@/lib/notifications";

type NotificationsContextValue = {
  data: NotificationsPayload;
  loading: boolean;
  refresh: () => void;
  notifyStatusChange: (label: string, projectName: string, newStatus: string) => void;
};

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

const EMPTY: NotificationsPayload = { overdue: [], dueSoon: [] };

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<NotificationsPayload>(EMPTY);
  const [loading, setLoading] = useState(true);
  const firedInitialToast = useRef(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const payload: NotificationsPayload = await res.json();
      setData(payload);

      if (!firedInitialToast.current) {
        firedInitialToast.current = true;
        const alreadyShown = sessionStorage.getItem("tracker_notif_shown");
        if (!alreadyShown) {
          sessionStorage.setItem("tracker_notif_shown", "1");
          if (payload.overdue.length > 0) {
            toast.error(
              `${payload.overdue.length} task${payload.overdue.length > 1 ? "s" : ""} overdue`,
              { id: "overdue-summary" }
            );
          }
          if (payload.dueSoon.length > 0) {
            toast(
              `${payload.dueSoon.length} task${payload.dueSoon.length > 1 ? "s" : ""} due soon`,
              { id: "due-soon-summary", icon: "⏰" }
            );
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const notifyStatusChange = useCallback(
    (label: string, projectName: string, newStatus: string) => {
      if (newStatus.toLowerCase() === "blocked") {
        toast.error(`"${label}" in ${projectName} is now Blocked`);
      }
      load();
    },
    [load]
  );

  return (
    <NotificationsContext.Provider value={{ data, loading, refresh: load, notifyStatusChange }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error("useNotifications must be used within NotificationsProvider");
  return ctx;
}
