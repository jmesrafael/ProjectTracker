"use client";

import { Copy, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import type { Column, Task } from "@/lib/db/schema";
import { EditableCell } from "./EditableCell";
import { STATUS_KEY } from "@/lib/template";
import { deleteTask, duplicateTask, updateTask } from "@/lib/actions";
import { useNotifications } from "@/components/notifications/NotificationsProvider";
import type { CellValue } from "./types";

export function TaskEditModal({
  task,
  columns,
  projectName,
  onClose,
  onLocalUpdate,
  onRemoved,
  onDuplicated,
}: {
  task: Task;
  columns: Column[];
  projectName: string;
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
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
          <h2 className="text-base font-semibold text-neutral-900">Edit task</h2>
          <button onClick={onClose} className="text-neutral-400 hover:text-neutral-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {titleColumn && (
            <div className="mb-4 rounded-lg border border-neutral-200">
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
                <label className="mb-1 block text-xs font-medium text-neutral-500">{col.label}</label>
                <div className="rounded-lg border border-neutral-200">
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

        <div className="flex items-center justify-between border-t border-neutral-100 px-5 py-4">
          <button
            onClick={handleDuplicate}
            className="flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-2 text-sm text-neutral-600 hover:bg-neutral-50"
          >
            <Copy className="h-3.5 w-3.5" /> Duplicate
          </button>
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      </div>
    </div>
  );
}
