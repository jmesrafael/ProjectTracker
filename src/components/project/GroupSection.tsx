"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Plus, Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import type { Column, Task } from "@/lib/db/schema";
import { TaskRow } from "./TaskRow";
import { createTask, deleteGroup, renameGroup } from "@/lib/actions";
import type { CellValue } from "./types";
import { THEMES, type ThemeTokens } from "@/lib/theme";

export function GroupSection({
  projectId,
  projectName,
  groupName,
  tasks,
  columns,
  columnWidths,
  theme = THEMES.neutral,
  selected,
  onToggleSelect,
  onLocalUpdate,
  onRemoved,
  onDuplicated,
  onTaskAdded,
  onGroupRenamed,
  onGroupDeleted,
}: {
  projectId: string;
  projectName: string;
  groupName: string;
  tasks: Task[];
  columns: Column[];
  columnWidths: Record<string, number>;
  theme?: ThemeTokens;
  selected: Set<string>;
  onToggleSelect: (taskId: string) => void;
  onLocalUpdate: (taskId: string, values: Record<string, CellValue>) => void;
  onRemoved: (taskId: string) => void;
  onDuplicated: (task: Task) => void;
  onTaskAdded: (task: Task) => void;
  onGroupRenamed: (oldName: string, newName: string) => void;
  onGroupDeleted: (groupName: string) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState(groupName);
  const [adding, setAdding] = useState(false);

  async function handleAddTask() {
    setAdding(true);
    try {
      const firstTextCol = columns.find((c) => c.type === "text");
      const id = await createTask(projectId, groupName, firstTextCol ? { [firstTextCol.key]: "New task" } : {});
      onTaskAdded({
        id: id as string,
        projectId,
        groupName,
        groupOrder: 0,
        order: tasks.length,
        values: firstTextCol ? { [firstTextCol.key]: "New task" } : {},
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setAdding(false);
    }
  }

  async function handleRename() {
    if (!nameDraft.trim() || nameDraft === groupName) {
      setRenaming(false);
      return;
    }
    await renameGroup(projectId, groupName, nameDraft.trim());
    onGroupRenamed(groupName, nameDraft.trim());
    setRenaming(false);
    toast.success("Group renamed");
  }

  async function handleDelete() {
    if (!confirm(`Delete group "${groupName}" and all its tasks?`)) return;
    await deleteGroup(projectId, groupName);
    onGroupDeleted(groupName);
    toast.success("Group deleted");
  }

  return (
    <div className="mb-4">
      <div className="group/header flex items-center gap-2 rounded-t-lg bg-neutral-100 px-3 py-2">
        <button onClick={() => setCollapsed((c) => !c)} className="text-neutral-500 hover:text-neutral-800">
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {renaming ? (
          <input
            autoFocus
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={handleRename}
            onKeyDown={(e) => e.key === "Enter" && handleRename()}
            className="rounded border border-neutral-300 px-2 py-0.5 text-sm font-medium"
          />
        ) : (
          <span className="text-sm font-medium text-neutral-800">{groupName}</span>
        )}
        <span className="text-xs text-neutral-400">{tasks.length}</span>
        <div className="relative ml-auto opacity-0 group-hover/header:opacity-100">
          <button onClick={() => setMenuOpen((v) => !v)} className="rounded p-1 text-neutral-400 hover:bg-neutral-200">
            <Pencil className="h-3.5 w-3.5" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-7 z-40 w-32 rounded-lg border border-neutral-200 bg-white p-1 shadow-lg">
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    setRenaming(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-neutral-50"
                >
                  <Pencil className="h-3.5 w-3.5" /> Rename
                </button>
                <button
                  onClick={handleDelete}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {!collapsed && (
        <div>
          {tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              columns={columns}
              columnWidths={columnWidths}
              projectName={projectName}
              theme={theme}
              selected={selected.has(task.id)}
              onToggleSelect={onToggleSelect}
              onLocalUpdate={onLocalUpdate}
              onRemoved={onRemoved}
              onDuplicated={onDuplicated}
            />
          ))}
          <button
            onClick={handleAddTask}
            disabled={adding}
            className="flex w-full items-center gap-1.5 px-3 py-2 text-left text-sm text-neutral-400 hover:bg-neutral-50 hover:text-neutral-700"
          >
            <Plus className="h-3.5 w-3.5" /> Add task
          </button>
        </div>
      )}
    </div>
  );
}
