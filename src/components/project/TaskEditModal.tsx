"use client";

import { Copy, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import type { Column, Task } from "@/lib/db/schema";
import { EditableCell } from "./EditableCell";
import { STATUS_KEY } from "@/lib/template";
import { deleteTask, duplicateTask, updateTask } from "@/lib/actions";
import { useNotifications } from "@/components/notifications/NotificationsProvider";
import type { CellValue } from "./types";
import { THEMES, type ThemeTokens } from "@/lib/theme";

export function TaskEditModal({
  task,
  columns,
  projectName,
  theme = THEMES.neutral,
  onClose,
  onLocalUpdate,
  onRemoved,
  onDuplicated,
}: {
  task: Task;
  columns: Column[];
  projectName: string;
  theme?: ThemeTokens;
  onClose: () => void;
  onLocalUpdate: (taskId: string, values: Record<string, CellValue>) => void;
  onRemoved: (taskId: string) => void;
  onDuplicated: (task: Task) => void;
}) {
  const { notifyStatusChange } = useNotifications();
  const sorted = [...columns].sort((a, b) => a.order - b.order);
  const titleColumn = sorted.find((c) => c.key === "task") ?? sorted.find((c) => c.type === "text");
  const restColumns = sorted.filter((c) => c.id !== titleColumn?.id);

  async function handleSave(colKey: string, value: CellValue) {
    onLocalUpdate(task.id, { [colKey]: value });
    await updateTask(task.id, { [colKey]: value });
    toast.success("Saved", { id: `saved-${task.id}-${colKey}`, duration: 1500 });
    if (colKey === STATUS_KEY && typeof value === "string") {
      const label = titleColumn ? task.values?.[titleColumn.key] : "Task";
      notifyStatusChange(String(label || "Task"), projectName, value);
    }
  }

  async function handleDelete() {
    if (!confirm("Delete this task?")) return;
    onRemoved(task.id);
    await deleteTask(task.id);
    toast.success("Task deleted");
    onClose();
  }

  async function handleDuplicate() {
    const newId = await duplicateTask(task.id);
    if (newId) {
      onDuplicated({ ...task, id: newId });
      toast.success("Task duplicated");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className={`flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl ${theme.surfaceBg} shadow-xl`}>
        <div className={`flex items-center justify-between border-b ${theme.surfaceBorder} px-5 py-4`}>
          <h2 className={`text-base font-semibold ${theme.textPrimary}`}>Edit task</h2>
          <button onClick={onClose} className={`${theme.textMuted} hover:opacity-70`}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {titleColumn && (
            <div className={`mb-4 rounded-lg border ${theme.surfaceBorder}`}>
              <EditableCell
                column={titleColumn}
                value={task.values?.[titleColumn.key] ?? null}
                onSave={(v) => handleSave(titleColumn.key, v)}
              />
            </div>
          )}

          <div className="flex flex-col gap-3">
            {restColumns.map((col) => (
              <div key={col.id}>
                <label className={`mb-1 block text-xs font-medium ${theme.textMuted}`}>{col.label}</label>
                <div className={`rounded-lg border ${theme.surfaceBorder}`}>
                  <EditableCell
                    column={col}
                    value={task.values?.[col.key] ?? null}
                    onSave={(v) => handleSave(col.key, v)}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={`flex items-center justify-between border-t ${theme.surfaceBorder} px-5 py-4`}>
          <button
            onClick={handleDuplicate}
            className={`flex items-center gap-1.5 rounded-lg border ${theme.surfaceBorder} px-3 py-2 text-sm ${theme.textMuted} hover:opacity-80`}
          >
            <Copy className="h-3.5 w-3.5" /> Duplicate
          </button>
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 rounded-lg border border-red-500/30 px-3 py-2 text-sm text-red-500 hover:bg-red-500/10"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      </div>
    </div>
  );
}
