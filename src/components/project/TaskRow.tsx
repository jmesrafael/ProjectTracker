"use client";

import { useState, useRef, useEffect } from "react";
import { MoreVertical, Copy, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import type { Column, Task } from "@/lib/db/schema";
import { EditableCell } from "./EditableCell";
import { computeDaysLeft, computeHealth, HEALTH_COLORS } from "@/lib/derived";
import { STATUS_KEY, DUE_DATE_KEY } from "@/lib/template";
import { deleteTask, duplicateTask, updateTask } from "@/lib/actions";
import type { CellValue } from "./types";
import { useNotifications } from "@/components/notifications/NotificationsProvider";
import { THEMES, type ThemeTokens } from "@/lib/theme";

export function TaskRow({
  task,
  columns,
  columnWidths,
  projectName,
  theme = THEMES.neutral,
  selected,
  onToggleSelect,
  onLocalUpdate,
  onRemoved,
  onDuplicated,
}: {
  task: Task;
  columns: Column[];
  columnWidths: Record<string, number>;
  projectName: string;
  theme?: ThemeTokens;
  selected: boolean;
  onToggleSelect: (taskId: string) => void;
  onLocalUpdate: (taskId: string, values: Record<string, CellValue>) => void;
  onRemoved: (taskId: string) => void;
  onDuplicated: (task: Task) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const { notifyStatusChange } = useNotifications();

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function handleSave(colKey: string, value: CellValue) {
    onLocalUpdate(task.id, { [colKey]: value });
    await updateTask(task.id, { [colKey]: value });
    toast.success("Saved", { id: `saved-${task.id}-${colKey}`, duration: 1500 });
    if (colKey === STATUS_KEY && typeof value === "string") {
      const taskLabelValue =
        (task.values?.["task"] as string) || (columns.find((c) => c.type === "text") ? task.values?.[columns.find((c) => c.type === "text")!.key] : "") || "Task";
      notifyStatusChange(String(taskLabelValue), projectName, value);
    }
  }

  async function handleDelete() {
    if (!confirm("Delete this task?")) return;
    onRemoved(task.id);
    await deleteTask(task.id);
    toast.success("Task deleted");
  }

  async function handleDuplicate() {
    setMenuOpen(false);
    const newId = await duplicateTask(task.id);
    if (newId) {
      onDuplicated({ ...task, id: newId });
      toast.success("Task duplicated");
    }
  }

  const daysLeft = computeDaysLeft(task.values?.[STATUS_KEY], task.values?.[DUE_DATE_KEY]);
  const health = computeHealth(task.values?.[STATUS_KEY], task.values?.[DUE_DATE_KEY]);

  return (
    <div className={`group flex border-b border-neutral-100 hover:bg-neutral-50/60 ${selected ? "bg-blue-50/60" : ""}`}>
      <div className="flex w-8 shrink-0 items-center justify-center border-r border-neutral-100">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onToggleSelect(task.id)}
          className="h-3.5 w-3.5 rounded border-neutral-300"
        />
      </div>
      {columns.map((col) => (
        <div
          key={col.id}
          style={{ width: columnWidths[col.key] }}
          className="shrink-0 border-r border-neutral-100 last:border-r-0"
        >
          <EditableCell
            column={col}
            value={task.values?.[col.key] ?? null}
            theme={theme}
            onSave={(v) => handleSave(col.key, v)}
          />
        </div>
      ))}
      <div className="w-28 shrink-0 border-r border-neutral-100 px-3 py-2 text-sm text-neutral-600">
        {daysLeft}
      </div>
      <div className="w-32 shrink-0 px-3 py-2">
        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${HEALTH_COLORS[health]}`}>
          {health}
        </span>
      </div>
      <div className="relative flex w-10 shrink-0 items-center justify-center opacity-0 group-hover:opacity-100" ref={menuRef}>
        <button onClick={() => setMenuOpen((v) => !v)} className="text-neutral-400 hover:text-neutral-700">
          <MoreVertical className="h-4 w-4" />
        </button>
        {menuOpen && (
          <div className="absolute right-0 top-8 z-40 w-36 rounded-lg border border-neutral-200 bg-white p-1 shadow-lg">
            <button
              onClick={handleDuplicate}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-neutral-700 hover:bg-neutral-50"
            >
              <Copy className="h-3.5 w-3.5" /> Duplicate
            </button>
            <button
              onClick={handleDelete}
              className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
