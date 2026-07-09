"use client";

import { X } from "lucide-react";
import type { Column } from "@/lib/db/schema";

export type Filters = { overdueOnly: boolean; byColumn: Record<string, string> };

export function FilterBar({
  columns,
  filters,
  onChange,
}: {
  columns: Column[];
  filters: Filters;
  onChange: (filters: Filters) => void;
}) {
  const selectColumns = columns.filter((c) => c.type === "select" || c.type === "multi_select");
  const hasActiveFilters =
    filters.overdueOnly || Object.values(filters.byColumn).some((v) => v);

  return (
    <div className="flex flex-wrap items-center gap-2">
      {selectColumns.map((col) => (
        <select
          key={col.id}
          value={filters.byColumn[col.key] ?? ""}
          onChange={(e) =>
            onChange({ ...filters, byColumn: { ...filters.byColumn, [col.key]: e.target.value } })
          }
          className="rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-neutral-600 outline-none focus:border-neutral-400"
        >
          <option value="">All {col.label}</option>
          {(col.options ?? []).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      ))}
      <label className="flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs text-neutral-600">
        <input
          type="checkbox"
          checked={filters.overdueOnly}
          onChange={(e) => onChange({ ...filters, overdueOnly: e.target.checked })}
          className="h-3.5 w-3.5"
        />
        Overdue only
      </label>
      {hasActiveFilters && (
        <button
          onClick={() => onChange({ overdueOnly: false, byColumn: {} })}
          className="flex items-center gap-1 text-xs text-neutral-400 hover:text-neutral-700"
        >
          <X className="h-3 w-3" /> Clear
        </button>
      )}
    </div>
  );
}
