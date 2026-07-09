"use client";

import { useState } from "react";
import { X, Plus, Trash2, Eye, EyeOff, ChevronUp, ChevronDown, Settings2 } from "lucide-react";
import toast from "react-hot-toast";
import type { Column, ColumnType, SelectOption } from "@/lib/db/schema";
import { createColumn, deleteColumn, reorderColumns, updateColumn } from "@/lib/actions";
import { COLOR_CHOICES } from "@/lib/colors";
import { THEMES, type ThemeTokens } from "@/lib/theme";

const COLUMN_TYPES: { value: ColumnType; label: string }[] = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "select", label: "Select (dropdown)" },
  { value: "multi_select", label: "Multi-select (assign multiple)" },
  { value: "checkbox", label: "Checkbox" },
  { value: "link", label: "Link" },
  { value: "percent", label: "Percent" },
];

export function ManageColumnsPanel({
  projectId,
  columns,
  onChange,
  theme = THEMES.neutral,
}: {
  projectId: string;
  columns: Column[];
  onChange: () => void;
  theme?: ThemeTokens;
}) {
  const [open, setOpen] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newType, setNewType] = useState<ColumnType>("text");
  const [newOptions, setNewOptions] = useState<SelectOption[]>([]);
  const [newOptionLabel, setNewOptionLabel] = useState("");

  const sorted = [...columns].sort((a, b) => a.order - b.order);

  function addOption() {
    if (!newOptionLabel.trim()) return;
    const color = COLOR_CHOICES[newOptions.length % COLOR_CHOICES.length];
    setNewOptions((opts) => [
      ...opts,
      { value: newOptionLabel.trim().toLowerCase().replace(/\s+/g, "_"), label: newOptionLabel.trim(), color },
    ]);
    setNewOptionLabel("");
  }

  async function handleAddColumn() {
    if (!newLabel.trim()) return;
    await createColumn(projectId, {
      label: newLabel.trim(),
      type: newType,
      options: newType === "select" || newType === "multi_select" ? newOptions : undefined,
    });
    toast.success("Column added");
    setNewLabel("");
    setNewType("text");
    setNewOptions([]);
    onChange();
  }

  async function handleToggleVisible(col: Column) {
    await updateColumn(col.id, { visible: !col.visible });
    onChange();
  }

  async function handleDelete(col: Column) {
    if (!confirm(`Delete column "${col.label}"? This removes its data from all tasks.`)) return;
    await deleteColumn(col.id);
    toast.success("Column deleted");
    onChange();
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const next = [...sorted];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    await reorderColumns(projectId, next.map((c) => c.id));
    onChange();
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition hover:opacity-80 ${theme.surfaceBorder} ${theme.surfaceBg} ${theme.textMuted}`}
      >
        <Settings2 className="h-3.5 w-3.5" /> Manage columns
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className={`flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl shadow-xl ${theme.surfaceBg}`}>
            <div className={`flex items-center justify-between border-b px-5 py-4 ${theme.surfaceBorder}`}>
              <h2 className={`text-base font-semibold ${theme.textPrimary}`}>Manage Columns</h2>
              <button onClick={() => setOpen(false)} className={`${theme.textMuted} hover:opacity-70`}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <div className="mb-4 flex flex-col gap-1.5">
                {sorted.map((col, idx) => (
                  <div
                    key={col.id}
                    className="flex items-center gap-2 rounded-lg border border-neutral-100 px-3 py-2"
                  >
                    <div className="flex flex-col">
                      <button
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, -1)}
                        className="text-neutral-300 hover:text-neutral-600 disabled:opacity-30"
                      >
                        <ChevronUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        disabled={idx === sorted.length - 1}
                        onClick={() => handleMove(idx, 1)}
                        className="text-neutral-300 hover:text-neutral-600 disabled:opacity-30"
                      >
                        <ChevronDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-neutral-800">{col.label}</div>
                      <div className="text-xs text-neutral-400">{col.type}</div>
                    </div>
                    <button
                      onClick={() => handleToggleVisible(col)}
                      className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                      title={col.visible ? "Hide" : "Show"}
                    >
                      {col.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => handleDelete(col)}
                      className="rounded-md p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-dashed border-neutral-300 p-3">
                <div className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-400">
                  Add column
                </div>
                <div className="flex flex-col gap-2">
                  <input
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    placeholder="Column name"
                    className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-200"
                  />
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as ColumnType)}
                    className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-200"
                  >
                    {COLUMN_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>

                  {(newType === "select" || newType === "multi_select") && (
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        {newOptions.map((opt) => (
                          <span key={opt.value} className={`rounded-full px-2 py-0.5 text-xs font-medium ${opt.color}`}>
                            {opt.label}
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          value={newOptionLabel}
                          onChange={(e) => setNewOptionLabel(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && addOption()}
                          placeholder="Option label"
                          className="flex-1 rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-200"
                        />
                        <button
                          onClick={addOption}
                          className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm text-neutral-600 hover:bg-neutral-50"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    onClick={handleAddColumn}
                    disabled={!newLabel.trim()}
                    className={`mt-1 flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition disabled:opacity-50 ${theme.accentBg} ${theme.accentBgHover} ${theme.accentText}`}
                  >
                    <Plus className="h-4 w-4" /> Add Column
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
