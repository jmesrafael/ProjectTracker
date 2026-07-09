"use client";

import { useState, useRef, useEffect, type Dispatch, type SetStateAction } from "react";
import { useRouter } from "next/navigation";
import { MoreVertical, Copy, Trash2, Plus, Pencil, GripVertical } from "lucide-react";
import toast from "react-hot-toast";
import type { Column, Project, Task } from "@/lib/db/schema";
import { ColumnBadge } from "./ColumnBadge";
import { TaskEditModal } from "./TaskEditModal";
import { computeDaysLeft, computeHealth, HEALTH_COLORS } from "@/lib/derived";
import { STATUS_KEY, DUE_DATE_KEY } from "@/lib/template";
import { taskLabel } from "@/lib/task-metrics";
import { accentForColor } from "@/lib/colors";
import { createTask, deleteTask, duplicateTask, reorderTasks, updateColumn, updateTask } from "@/lib/actions";
import { useNotifications } from "@/components/notifications/NotificationsProvider";
import type { CellValue } from "./types";
import type { SelectOption } from "@/lib/db/schema";
import { THEMES, type ThemeTokens } from "@/lib/theme";

const UNSET = "__unset__";

type DragKind = "card" | "column" | null;

export function KanbanTab({
  project,
  columns,
  tasks,
  setTasks,
  theme = THEMES.neutral,
}: {
  project: Project;
  columns: Column[];
  tasks: Task[];
  setTasks: Dispatch<SetStateAction<Task[]>>;
  theme?: ThemeTokens;
}) {
  const router = useRouter();
  const { notifyStatusChange } = useNotifications();

  const statusColumn = columns.find((c) => c.key === STATUS_KEY);
  const titleColumn = columns.find((c) => c.key === "task") ?? columns.find((c) => c.type === "text");
  const DEFAULT_CARD_FIELDS = ["assignee", "owner", "priority", "__due_date__", "__health__"];
  const cardFields = project.kanbanCardFields ?? DEFAULT_CARD_FIELDS;
  const cardColumns = columns.filter(
    (c) => c.key !== STATUS_KEY && c.id !== titleColumn?.id && cardFields.includes(c.key)
  );

  const serverOptions = statusColumn?.options ?? [];
  // Local ordering of status options so column drag-reorder feels instant; re-synced
  // from the server value whenever that set changes.
  const [statusOrder, setStatusOrder] = useState<string[]>(serverOptions.map((o) => o.value));
  const serverKey = serverOptions.map((o) => o.value).join("|");
  const [prevServerKey, setPrevServerKey] = useState(serverKey);
  if (serverKey !== prevServerKey) {
    setPrevServerKey(serverKey);
    setStatusOrder(serverOptions.map((o) => o.value));
  }

  // Drag state in refs — dragover/drop fire rapidly and need fresh values.
  const dragKind = useRef<DragKind>(null);
  const cardDragId = useRef<string | null>(null);
  const colDragValue = useRef<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  function resetDrag() {
    dragKind.current = null;
    cardDragId.current = null;
    colDragValue.current = null;
    setDragOverCol(null);
  }

  if (!statusColumn) {
    return (
      <div className={`rounded-2xl border border-dashed py-12 text-center text-sm ${theme.surfaceBorder} ${theme.textMuted}`}>
        Add a &quot;Status&quot; column to use the Kanban board.
      </div>
    );
  }

  const optionByValue = new Map(serverOptions.map((o) => [o.value, o]));
  const orderedOptions = statusOrder
    .map((v) => optionByValue.get(v))
    .filter((o): o is SelectOption => Boolean(o));
  const boardColumns: { value: string; option?: SelectOption }[] = [
    ...orderedOptions.map((o) => ({ value: o.value, option: o })),
    { value: UNSET, option: undefined },
  ];

  function inColumn(t: Task, statusValue: string): boolean {
    const s = t.values?.[STATUS_KEY];
    if (statusValue === UNSET) return !s || !serverOptions.some((o) => o.value === s);
    return s === statusValue;
  }

  function tasksForColumn(statusValue: string): Task[] {
    return tasks.filter((t) => inColumn(t, statusValue));
  }

  // ----- Column reorder (persists the status option order) -----
  function reorderColumnsTo(targetValue: string) {
    const from = colDragValue.current;
    if (!from || from === targetValue || targetValue === UNSET) return;
    const order = [...statusOrder];
    const fromIdx = order.indexOf(from);
    const toIdx = order.indexOf(targetValue);
    if (fromIdx < 0 || toIdx < 0) return;
    order.splice(fromIdx, 1);
    order.splice(toIdx, 0, from);
    setStatusOrder(order);
    const newOptions = order
      .map((v) => optionByValue.get(v))
      .filter((o): o is SelectOption => Boolean(o));
    updateColumn(statusColumn!.id, { options: newOptions }).then(() => {
      toast.success("Column order saved", { id: "kanban-col-order", duration: 1000 });
      router.refresh();
    });
  }

  // ----- Card move / reorder -----
  function moveCard(cardId: string | null, toStatusValue: string, beforeCardId: string | null) {
    if (!cardId) return;
    const dragged = tasks.find((t) => t.id === cardId);
    if (!dragged) return;
    const newStatus = toStatusValue === UNSET ? null : toStatusValue;
    const statusChanged = (dragged.values?.[STATUS_KEY] ?? null) !== newStatus;
    const draggedNew: Task = { ...dragged, values: { ...dragged.values, [STATUS_KEY]: newStatus } };

    const without = tasks.filter((t) => t.id !== cardId);
    let insertAt: number;
    if (beforeCardId && beforeCardId !== cardId) {
      insertAt = without.findIndex((t) => t.id === beforeCardId);
      if (insertAt < 0) insertAt = without.length;
    } else {
      // Append after the last task currently in the target column.
      let lastIdx = -1;
      without.forEach((t, i) => {
        if (inColumn(t, toStatusValue)) lastIdx = i;
      });
      insertAt = lastIdx + 1;
    }
    const result = [...without.slice(0, insertAt), draggedNew, ...without.slice(insertAt)];
    setTasks(result);

    if (statusChanged) {
      updateTask(cardId, { [STATUS_KEY]: newStatus });
      if (newStatus) notifyStatusChange(taskLabel(dragged, columns), project.name, newStatus);
    }
    reorderTasks(project.id, result.map((t) => t.id));
    toast.success("Saved", { id: `kanban-${cardId}`, duration: 1000 });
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
        const isColumn = value !== UNSET;
        return (
          <div
            key={value}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverCol(value);
            }}
            onDragLeave={() => setDragOverCol((v) => (v === value ? null : v))}
            onDrop={(e) => {
              e.preventDefault();
              if (dragKind.current === "column") reorderColumnsTo(value);
              else if (dragKind.current === "card") moveCard(cardDragId.current, value, null);
              resetDrag();
            }}
            className={`flex w-72 shrink-0 flex-col overflow-hidden rounded-xl border transition ${
              dragOverCol === value ? "border-neutral-400 ring-2 ring-neutral-300" : theme.surfaceBorder
            } ${theme.isDark ? "bg-white/5" : accent.tint}`}
          >
            <div className={`h-1.5 shrink-0 ${accent.bar}`} />
            <div className="flex flex-1 flex-col p-2">
              <div
                draggable={isColumn}
                onDragStart={(e) => {
                  if (!isColumn) return;
                  e.stopPropagation();
                  dragKind.current = "column";
                  colDragValue.current = value;
                }}
                onDragEnd={resetDrag}
                className={`mb-2 flex items-center justify-between rounded-md px-1 py-1 ${
                  isColumn ? `cursor-grab ${theme.kanbanAddHover} active:cursor-grabbing` : ""
                }`}
              >
                <div className="flex items-center gap-1.5">
                  {isColumn && <GripVertical className="h-3.5 w-3.5 text-neutral-400" />}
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
                    theme={theme}
                    onDragStartCard={() => {
                      dragKind.current = "card";
                      cardDragId.current = task.id;
                    }}
                    onDragEndCard={resetDrag}
                    onDropOnCard={() => {
                      if (dragKind.current === "card") moveCard(cardDragId.current, value, task.id);
                      resetDrag();
                    }}
                    onLocalUpdate={handleLocalUpdate}
                    onRemoved={handleRemoved}
                    onDuplicated={handleDuplicated}
                  />
                ))}
              </div>

              <button
                onClick={() => handleAddCard(value)}
                className={`mt-2 flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-sm ${theme.textMuted} ${theme.kanbanAddHover} hover:text-neutral-700`}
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
  theme,
  onDragStartCard,
  onDragEndCard,
  onDropOnCard,
  onLocalUpdate,
  onRemoved,
  onDuplicated,
}: {
  task: Task;
  columns: Column[];
  cardColumns: Column[];
  cardFields: string[];
  projectName: string;
  theme: ThemeTokens;
  onDragStartCard: () => void;
  onDragEndCard: () => void;
  onDropOnCard: () => void;
  onLocalUpdate: (taskId: string, values: Record<string, CellValue>) => void;
  onRemoved: (id: string) => void;
  onDuplicated: (task: Task) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [dropBefore, setDropBefore] = useState(false);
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
      onDragStart={(e) => {
        e.stopPropagation();
        onDragStartCard();
      }}
      onDragEnd={onDragEndCard}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setDropBefore(true);
      }}
      onDragLeave={() => setDropBefore(false)}
      onDrop={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setDropBefore(false);
        onDropOnCard();
      }}
      onClick={() => setEditOpen(true)}
      className={`group cursor-grab rounded-lg border ${theme.surfaceBg} p-3 shadow-sm transition hover:shadow-md active:cursor-grabbing ${
        dropBefore ? "border-neutral-900 ring-2 ring-neutral-300" : theme.surfaceBorder
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={`text-sm font-medium ${theme.textPrimary}`}>{label}</p>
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
              className={`absolute right-0 top-6 z-40 w-36 rounded-lg border p-1 shadow-lg ${theme.surfaceBorder} ${theme.surfaceBg}`}
            >
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setEditOpen(true);
                }}
                className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm ${theme.textPrimary} hover:opacity-80`}
              >
                <Pencil className="h-3.5 w-3.5" /> Edit
              </button>
              <button
                onClick={handleDuplicate}
                className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm ${theme.textPrimary} hover:opacity-80`}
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
            theme={theme}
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
