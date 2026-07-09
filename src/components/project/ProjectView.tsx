"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pin, PinOff, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import type { Column, Project, Task } from "@/lib/db/schema";
import { TableTab } from "./TableTab";
import { KanbanTab } from "./KanbanTab";
import { AnalyticsTab } from "./AnalyticsTab";
import { SettingsTab } from "./SettingsTab";
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal";
import { deleteProject, togglePinProject } from "@/lib/actions";
import { getTheme } from "@/lib/theme";

const TABS = ["table", "kanban", "analytics", "settings"] as const;
type TabId = (typeof TABS)[number];

export function ProjectView({
  project,
  initialColumns,
  initialTasks,
}: {
  project: Project;
  initialColumns: Column[];
  initialTasks: Task[];
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("table");
  const [tasks, setTasks] = useState(initialTasks);
  const [pinned, setPinned] = useState(project.pinned);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const theme = getTheme(project.theme);

  async function handlePinToggle() {
    setPinned((p) => !p);
    await togglePinProject(project.id, !pinned);
    toast.success(pinned ? "Unpinned" : "Pinned");
  }

  async function handleDeleteConfirmed() {
    setConfirmingDelete(false);
    await deleteProject(project.id);
    toast.success("Project deleted");
    router.push("/projects");
  }

  return (
    <div className={`flex-1 overflow-y-auto p-4 md:p-8 ${theme.pageBg} ${theme.textPrimary}`}>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className={`text-xl font-semibold ${theme.textPrimary}`}>{project.name}</h1>
          {project.description && (
            <p className={`mt-1 max-w-xl text-sm ${theme.textMuted}`}>{project.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handlePinToggle}
            className={`flex items-center gap-1.5 rounded-lg border ${theme.surfaceBorder} ${theme.surfaceBg} px-3 py-1.5 text-sm ${theme.textMuted} hover:opacity-80`}
          >
            {pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
            {pinned ? "Unpin" : "Pin"}
          </button>
          <button
            onClick={() => setConfirmingDelete(true)}
            className={`flex items-center gap-1.5 rounded-lg border ${theme.surfaceBorder} ${theme.surfaceBg} px-3 py-1.5 text-sm text-red-500 hover:bg-red-500/10`}
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      </div>

      {confirmingDelete && (
        <ConfirmDeleteModal
          title="Delete project"
          description={`This permanently removes "${project.name}" and all of its tasks. This cannot be undone.`}
          confirmText={`Delete ${project.name}`}
          onConfirm={handleDeleteConfirmed}
          onClose={() => setConfirmingDelete(false)}
          theme={theme}
        />
      )}

      <div className={`mb-6 flex gap-1 border-b ${theme.surfaceBorder}`}>
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`border-b-2 px-4 py-2 text-sm font-medium capitalize transition ${
              tab === t
                ? `${theme.tabActiveBorder} ${theme.tabActiveText}`
                : `border-transparent ${theme.textMuted} hover:opacity-80`
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "table" && (
        <TableTab project={project} initialColumns={initialColumns} tasks={tasks} setTasks={setTasks} theme={theme} />
      )}
      {tab === "kanban" && (
        <KanbanTab project={project} columns={initialColumns} tasks={tasks} setTasks={setTasks} theme={theme} />
      )}
      {tab === "analytics" && <AnalyticsTab columns={initialColumns} tasks={tasks} theme={theme} />}
      {tab === "settings" && <SettingsTab project={project} columns={initialColumns} theme={theme} />}
    </div>
  );
}
