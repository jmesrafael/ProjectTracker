import { getAllProjects } from "@/lib/queries";
import { Sidebar } from "@/components/Sidebar";
import { NotificationsProvider } from "@/components/notifications/NotificationsProvider";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const projects = await getAllProjects();
  const pinnedProjects = projects
    .filter((p) => p.pinned)
    .map((p) => ({ id: p.id, name: p.name }));

  return (
    <NotificationsProvider>
      <div className="flex min-h-screen w-full">
        <Sidebar pinnedProjects={pinnedProjects} />
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </NotificationsProvider>
  );
}
