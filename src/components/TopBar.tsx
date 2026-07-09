import { NotificationBell } from "@/components/notifications/NotificationBell";

export function TopBar({ title }: { title?: string }) {
  return (
    <div className="hidden items-center justify-between border-b border-neutral-200 bg-white px-6 py-3 md:flex">
      <h1 className="text-sm font-medium text-neutral-500">{title}</h1>
      <NotificationBell />
    </div>
  );
}
