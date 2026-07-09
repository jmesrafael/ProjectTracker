"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Download, ChevronDown, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import type { Column, Project, Task } from "@/lib/db/schema";
import { GroupSection } from "./GroupSection";
import { TableHeader, type SortState } from "./TableHeader";
import { FilterBar, type Filters } from "./FilterBar";
import { ManageColumnsPanel } from "./ManageColumnsPanel";
import { CsvImportModal } from "./CsvImportModal";
import { ColumnBadge } from "./ColumnBadge";
import { Popover } from "./Popover";
import { addGroup, bulkDeleteTasks, bulkUpdateTaskField } from "@/lib/actions";
import { computeColumnWidths } from "@/lib/column-width";
import { computeDaysLeft, computeHealth } from "@/lib/derived";
import { STATUS_KEY, DUE_DATE_KEY } from "@/lib/template";
import { exportTasksToCsv } from "@/lib/csv";
import type { CellValue } from "./types";
import type { Dispatch, SetStateAction } from "react";
import { THEMES, type ThemeTokens } from "@/lib/theme";

export function TableTab({
  project,
  initialColumns,
  tasks,
  setTasks,
  theme = THEMES.neutral,
}: {
  project: Project;
  initialColumns: Column[];
  tasks: Task[];
  setTasks: Dispatch<SetStateAction<Task[]>>;
  theme?: ThemeTokens;
}) {
  const router = useRouter();
  const [sort, setSort] = useState<SortState>(null);
  const [filters, setFilters] = useState<Filters>({ overdueOnly: false, byColumn: {} });
  const [addingGroup, setAddingGroup] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const visibleColumns = useMemo(
    () => [...initialColumns].filter((c) => c.visible).sort((a, b) => a.order - b.order),
    [initialColumns]
  );

  const columnWidths = useMemo(
    () => computeColumnWidths(visibleColumns, tasks),
    [visibleColumns, tasks]
  );

  function refreshStructure() {
    router.refresh();
  }

  function handleLocalUpdate(taskId: string, values: Record<string, CellValue>) {
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, values: { ...t.values, ...values } } : t))
    );
  }

  function handleRemoved(taskId: string) {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    refreshStructure();
  }

  function handleDuplicated(task: Task) {
    setTasks((prev) => [...prev, task]);
    refreshStructure();
  }

  function handleTaskAdded(task: Task) {
    setTasks((prev) => [...prev, task]);
    refreshStructure();
  }

  function handleGroupRenamed(oldName: string, newName: string) {
    setTasks((prev) => prev.map((t) => (t.groupName === oldName ? { ...t, groupName: newName } : t)));
    refreshStructure();
  }

  function handleGroupDeleted(groupName: string) {
    setTasks((prev) => prev.filter((t) => t.groupName !== groupName));
    refreshStructure();
  }

  async function handleAddGroup() {
    if (!newGroupName.trim()) return;
    await addGroup(project.id, newGroupName.trim());
    setNewGroupName("");
    setAddingGroup(false);
    toast.success("Group added");
    refreshStructure();
  }

  function sortValue(task: Task, key: string): string | number {
    if (key === "__days_left__") {
      const v = computeDaysLeft(task.values?.[STATUS_KEY], task.values?.[DUE_DATE_KEY]);
      return v === "Done" || v === "No due date" ? Number.MAX_SAFE_INTEGER : Number(v);
    }
    if (key === "__health__") {
      return computeHealth(task.values?.[STATUS_KEY], task.values?.[DUE_DATE_KEY]);
    }
    const v = task.values?.[key];
    if (v === null || v === undefined) return "";
    if (Array.isArray(v)) return v.join(", ");
    return v as string | number;
  }

  const filteredTasks = tasks.filter((task) => {
    if (filters.overdueOnly) {
      const health = computeHealth(task.values?.[STATUS_KEY], task.values?.[DUE_DATE_KEY]);
      if (health !== "Overdue") return false;
    }
    for (const [key, value] of Object.entries(filters.byColumn)) {
      if (!value) continue;
      const cellValue = task.values?.[key];
      if (Array.isArray(cellValue)) {
        if (!cellValue.includes(value)) return false;
      } else if (cellValue !== value) {
        return false;
      }
    }
    return true;
  });

  const sortedTasks = sort
    ? [...filteredTasks].sort((a, b) => {
        const av = sortValue(a, sort.key);
        const bv = sortValue(b, sort.key);
        const cmp = av < bv ? -1 : av > bv ? 1 : 0;
        return sort.dir === "asc" ? cmp : -cmp;
      })
    : filteredTasks;

  const groups = project.groups ?? [];
  const tasksByGroup = new Map<string, Task[]>();
  for (const group of groups) tasksByGroup.set(group, []);
  for (const task of sortedTasks) {
    if (!tasksByGroup.has(task.groupName)) tasksByGroup.set(task.groupName, []);
    tasksByGroup.get(task.groupName)!.push(task);
  }

  function handleSortChange(key: string) {
    setSort((prev) => {
      if (prev?.key === key) {
        return prev.dir === "asc" ? { key, dir: "desc" } : null;
      }
      return { key, dir: "asc" };
    });
  }

  function toggleSelect(taskId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  }

  function toggleSelectAll() {
    setSelected((prev) =>
      sortedTasks.every((t) => prev.has(t.id)) ? new Set() : new Set(sortedTasks.map((t) => t.id))
    );
  }

  async function handleBulkDelete() {
    const ids = [...selected];
    if (!confirm(`Delete ${ids.length} task${ids.length === 1 ? "" : "s"}?`)) return;
    setTasks((prev) => prev.filter((t) => !selected.has(t.id)));
    setSelected(new Set());
    await bulkDeleteTasks(ids);
    toast.success("Tasks deleted");
    refreshStructure();
  }

  async function handleBulkSetField(key: string, value: CellValue) {
    const ids = [...selected];
    setTasks((prev) => prev.map((t) => (selected.has(t.id) ? { ...t, values: { ...t.values, [key]: value } } : t)));
    setSelected(new Set());
    await bulkUpdateTaskField(ids, key, value);
    toast.success("Tasks updated");
  }

  const selectableColumns = visibleColumns.filter((c) => c.type === "select");
  const allSelected = sortedTasks.length > 0 && sortedTasks.every((t) => selected.has(t.id));
  const someSelected = sortedTasks.some((t) => selected.has(t.id));

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {selected.size > 0 ? (
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-neutral-700">{selected.size} selected</span>
            <BulkActionsMenu
              columns={selectableColumns}
              onSetField={handleBulkSetField}
              onDelete={handleBulkDelete}
            />
            <button
              onClick={() => setSelected(new Set())}
              className="text-sm text-neutral-400 hover:text-neutral-700"
            >
              Clear
            </button>
          </div>
        ) : (
          <FilterBar columns={visibleColumns} filters={filters} onChange={setFilters} />
        )}
        <div className="flex items-center gap-2">
          <ManageColumnsPanel projectId={project.id} columns={initialColumns} onChange={refreshStructure} theme={theme} />
          <CsvImportModal
            projectId={project.id}
            columns={visibleColumns}
            groups={groups}
            onImported={refreshStructure}
          />
          <button
            onClick={() => exportTasksToCsv(visibleColumns, tasks, project.name)}
            className="flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-sm text-neutral-600 transition hover:bg-neutral-50"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {groups.length === 0 && tasks.length === 0 ? (
        <div className={`rounded-2xl border border-dashed py-12 text-center text-sm ${theme.surfaceBorder} ${theme.textMuted}`}>
          No groups yet. Add one to start adding tasks.
        </div>
      ) : (
        <div className={`overflow-x-auto rounded-xl border ${theme.surfaceBorder} ${theme.surfaceBg}`}>
          {/* Single scroll container: header + all rows share one horizontal scroll,
              so columns stay aligned and extra columns scroll here (not the page). */}
          <div className="min-w-max">
            <TableHeader
              columns={visibleColumns}
              columnWidths={columnWidths}
              sort={sort}
              onSortChange={handleSortChange}
              allSelected={allSelected}
              someSelected={someSelected}
              onToggleAll={toggleSelectAll}
            />
            {groups.map((groupName) => (
              <GroupSection
                key={groupName}
                projectId={project.id}
                projectName={project.name}
                groupName={groupName}
                tasks={tasksByGroup.get(groupName) ?? []}
                columns={visibleColumns}
                columnWidths={columnWidths}
                theme={theme}
                selected={selected}
                onToggleSelect={toggleSelect}
                onLocalUpdate={handleLocalUpdate}
                onRemoved={handleRemoved}
                onDuplicated={handleDuplicated}
                onTaskAdded={handleTaskAdded}
                onGroupRenamed={handleGroupRenamed}
                onGroupDeleted={handleGroupDeleted}
              />
            ))}
          </div>
        </div>
      )}

      <div className="mt-3">
        {addingGroup ? (
          <div className="flex items-center gap-2">
            <input
              autoFocus
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddGroup()}
              placeholder="Group name"
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none focus:border-neutral-500"
            />
            <button
              onClick={handleAddGroup}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${theme.accentBg} ${theme.accentBgHover} ${theme.accentText}`}
            >
              Add
            </button>
            <button
              onClick={() => setAddingGroup(false)}
              className="text-sm text-neutral-400 hover:text-neutral-700"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setAddingGroup(true)}
            className="flex items-center gap-1.5 text-sm text-neutral-400 hover:text-neutral-700"
          >
            <Plus className="h-4 w-4" /> Add group
          </button>
        )}
      </div>
    </div>
  );
}

function BulkActionsMenu({
  columns,
  onSetField,
  onDelete,
}: {
  columns: Column[];
  onSetField: (key: string, value: CellValue) => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [openField, setOpenField] = useState<string | null>(null);
  const anchorRef = useRef<HTMLButtonElement>(null);
  const [fieldAnchorEls, setFieldAnchorEls] = useState<Record<string, HTMLButtonElement | null>>({});

  // Stable per-column ref callbacks: recomputed only when `columns` changes, so React
  // doesn't see a new ref identity (and re-fire the callback) on every unrelated render.
  const fieldAnchorCallbacks = useMemo(() => {
    const map: Record<string, (el: HTMLButtonElement | null) => void> = {};
    for (const col of columns) {
      map[col.key] = (el) => {
        setFieldAnchorEls((prev) => (prev[col.key] === el ? prev : { ...prev, [col.key]: el }));
      };
    }
    return map;
  }, [columns]);

  return (
    <div className="relative">
      <button
        ref={anchorRef}
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-sm text-neutral-600 transition hover:bg-neutral-50"
      >
        Bulk actions <ChevronDown className="h-3.5 w-3.5" />
      </button>
      {open && (
        <Popover anchorRef={anchorRef} onClose={() => setOpen(false)} minWidth={200}>
          {columns.map((col) => (
            <div key={col.id} className="relative">
              <button
                ref={fieldAnchorCallbacks[col.key]}
                onClick={() => setOpenField((k) => (k === col.key ? null : col.key))}
                className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm text-neutral-700 hover:bg-neutral-50"
              >
                Set {col.label} <ChevronDown className="h-3.5 w-3.5 -rotate-90 text-neutral-400" />
              </button>
              {openField === col.key && (
                <Popover
                  anchorRef={{ current: fieldAnchorEls[col.key] ?? null }}
                  onClose={() => setOpenField(null)}
                  minWidth={160}
                >
                  {(col.options ?? []).map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => {
                        onSetField(col.key, opt.value);
                        setOpenField(null);
                        setOpen(false);
                      }}
                      className="flex w-full items-center rounded-md px-2 py-1.5 hover:bg-neutral-50"
                    >
                      <ColumnBadge option={opt} />
                    </button>
                  ))}
                </Popover>
              )}
            </div>
          ))}
          <div className="my-1 border-t border-neutral-100" />
          <button
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </Popover>
      )}
    </div>
  );
}
