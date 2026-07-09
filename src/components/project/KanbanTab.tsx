"use client";

import { useState, useRef, useEffect, type Dispatch, type SetStateAction } from "react";
import { MoreVertical, Copy, Trash2, Plus, Pencil } from "lucide-react";
import toast from "react-hot-toast";
import type { Column, Project, Task } from "@/lib/db/schema";
import { ColumnBadge } from "./ColumnBadge";
import { TaskEditModal } from "./TaskEditModal";
import { computeDaysLeft, computeHealth, HEALTH_COLORS } from "@/lib/derived";
import { STATUS_KEY, DUE_DATE_KEY } from "@/lib/template";
import { taskLabel } from "@/lib/task-metrics";
import { accentForColor } from "@/lib/colors";
import { createTask, deleteTask, duplicateTask, updateTask } from "@/lib/actions";
import { useNotifications } from "@/components/notifications/NotificationsProvider";
import type { CellValue } from "./types";
import type { SelectOption } from "@/lib/db/schema";

const UNSET = "__unset__";

export function KanbanTab({
  project,
  columns,
  tasks,
  setTasks,
}: {
  project: Project;
  columns: Column[];
  tasks: Task[];
  setTasks: Dispatch<SetStateAction<Task[]>>;
}) {
  const { notifyStatusChange } = useNotifications();
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);

  const statusColumn = columns.find((c) => c.key === STATUS_KEY);
  const titleColumn = columns.find((c) => c.key === "task") ?? columns.find((c) => c.type === "text");
  const DEFAULT_CARD_FIELDS = ["assignee", "owner", "priority", "__due_date__", "__health__"];
  const cardFields = project.kanbanCardFields ?? DEFAULT_CARD_FIELDS;
  const cardColumns = columns.filter(
    (c) => c.key !== STATUS_KEY && c.id !== titleColumn?.id && cardFields.includes(c.key)
  );

  if (!statusColumn) {
    return (
      <div className="rounded-2xl border border-dashed border-neutral-300 py-12 text-center text-sm text-neutral-400">
        Add a &quot;Status&quot; column to use the Kanban board.
      </div>
    );
  }

  const statusOptions = statusColumn.options ?? [];
  const boardColumns: { value: string; option?: SelectOption }[] = [
    ...statusOptions.map((o) => ({ value: o.value, option: o })),
    { value: UNSET, option: undefined },
  ];

  function tasksForColumn(statusValue: string): Task[] {
    return tasks.filter((t) => {
      const s = t.values?.[STATUS_KEY];
      if (statusValue === UNSET) return !s || !statusOptions.some((o) => o.value === s);
      return s === statusValue;
    });
  }

  async function handleDrop(statusValue: string) {
    const id = dragId;
    setDragId(null);
    setDragOver(null);
    if (!id) return;
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const newStatus = statusValue === UNSET ? null : statusValue;
    if (task.values?.[STATUS_KEY] === newStatus) return;

    // Optimistic update — same source of truth the Table reads, so views stay in sync.
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, values: { ...t.values, [STATUS_KEY]: newStatus } } : t))
    );
    await updateTask(id, { [STATUS_KEY]: newStatus });
    toast.success("Saved", { id: `kanban-${id}`, duration: 1200 });
    if (newStatus) {
      notifyStatusChange(taskLabel(task, columns), project.name, newStatus);
    }
  }

  async function handleAddCard(statusValue: string) {
    const firstTextCol = columns.find((c) => c.type === "text");
    const values: Record<string, string | null> = {};
    if (firstTextCol) values[firstTextCol.key] = "New task";
    if (statusValue !== UNSET) values[STATUS_KEY] = statusValue;
    const groupName = project.groups?.[0] ?? "To-Do";
    const id = await createTask(project.id, groupName, values);
    setTasks((prev) => [
      ...prev,
      {
        id: id as string,
        projectId: project.id,
        groupName,
        groupOrder: 0,
        order: prev.length,
        values,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ]);
  }

  function handleLocalUpdate(taskId: string, values: Record<string, CellValue>) {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, values: { ...t.values, ...values } } : t))
    );
  }

  function handleRemoved(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  function handleDuplicated(task: Task) {
    setTasks((prev) => [...prev, task]);
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {boardColumns.map(({ value, option }) => {
        const colTasks = tasksForColumn(value);
        const accent = accentForColor(option?.color);
        return (
          <div
            key={value}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(value);
            }}
            onDragLeave={() => setDragOver((v) => (v === value ? null : v))}
            onDrop={() => handleDrop(value)}
            className={`flex w-72 shrink-0 flex-col overflow-hidden rounded-xl border transition ${
              dragOver === value ? "border-neutral-400 bg-neutral-100" : `border-neutral-200 ${accent.tint}`
            }`}
          >
            <div className={`h-1.5 shrink-0 ${accent.bar}`} />
            <div className="flex flex-1 flex-col p-2">
              <div className="mb-2 flex items-center justify-between px-1 py-1">
                <div className="flex items-center gap-2">
                  {option ? (
                    <ColumnBadge option={option} />
                  ) : (
                    <span className="text-sm font-medium text-neutral-500">Unset</span>
                  )}
                  <span className="text-xs text-neutral-400">{colTasks.length}</span>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-2">
                {colTasks.map((task) => (
                  <KanbanCard
                    key={task.id}
                    task={task}
                    columns={columns}
                    cardColumns={cardColumns}
                    cardFields={cardFields}
                    projectName={project.name}
                    onDragStart={() => setDragId(task.id)}
                    onLocalUpdate={handleLocalUpdate}
                    onRemoved={handleRemoved}
                    onDuplicated={handleDuplicated}
                  />
                ))}
              </div>

              <button
                onClick={() => handleAddCard(value)}
                className="mt-2 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-sm text-neutral-400 hover:bg-white/60 hover:text-neutral-700"
              >
                <Plus className="h-3.5 w-3.5" /> Add task
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function KanbanCard({
  task,
  columns,
  cardColumns,
  cardFields,
  projectName,
  onDragStart,
  onLocalUpdate,
  onRemoved,
  onDuplicated,
}: {
  task: Task;
  columns: Column[];
  cardColumns: Column[];
  cardFields: string[];
  projectName: string;
  onDragStart: () => void;
  onLocalUpdate: (taskId: string, values: Record<string, CellValue>) => void;
  onRemoved: (id: string) => void;
  onDuplicated: (task: Task) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const label = taskLabel(task, columns);
  const showDueDate = cardFields.includes("__due_date__");
  const showHealth = cardFields.includes("__health__");
  const daysLeft = computeDaysLeft(task.values?.[STATUS_KEY], task.values?.[DUE_DATE_KEY]);
  const health = computeHealth(task.values?.[STATUS_KEY], task.values?.[DUE_DATE_KEY]);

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

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onClick={() => setEditOpen(true)}
      className="group cursor-grab rounded-lg border border-neutral-200 bg-white p-3 shadow-sm transition hover:shadow-md hover:border-neutral-300 active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-neutral-800">{label}</p>
        <div className="relative" ref={menuRef}>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((v) => !v);
            }}
            className="shrink-0 text-neutral-300 opacity-0 transition hover:text-neutral-600 group-hover:opacity-100"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
          {menuOpen && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-0 top-6 z-40 w-36 rounded-lg border border-neutral-200 bg-white p-1 shadow-lg"
            >
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setEditOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-neutral-700 hover:bg-neutral-50"
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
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

      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {cardColumns.map((col) => {
          const v = task.values?.[col.key];
          if (v === null || v === undefined || v === "") return null;
          if (col.type === "select" || col.type === "multi_select") {
            const vals = Array.isArray(v) ? v : [v as string];
            const opts = (col.options ?? []).filter((o) => vals.includes(o.value));
            return opts.map((o) => <ColumnBadge key={`${col.id}-${o.value}`} option={o} />);
          }
          if (col.type === "checkbox") return null;
          return (
            <span key={col.id} className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">
              {String(v)}
            </span>
          );
        })}
      </div>

      {health !== "No due date" && (showHealth || showDueDate) && (
        <div className="mt-2 flex items-center gap-2 text-xs">
          {showHealth && (
            <span className={`rounded-full px-2 py-0.5 font-medium ${HEALTH_COLORS[health]}`}>{health}</span>
          )}
          {showDueDate && health !== "Done" && <span className="text-neutral-400">{daysLeft}d</span>}
        </div>
      )}

      {editOpen && (
        <div onClick={(e) => e.stopPropagation()}>
          <TaskEditModal
            task={task}
            columns={columns}
            projectName={projectName}
            onClose={() => setEditOpen(false)}
            onLocalUpdate={onLocalUpdate}
            onRemoved={onRemoved}
            onDuplicated={onDuplicated}
          />
        </div>
      )}
    </div>
  );
}
