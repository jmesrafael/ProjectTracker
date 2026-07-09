"use client";

import { useEffect, useRef } from "react";
import { ArrowUp, ArrowDown, ChevronsUpDown } from "lucide-react";
import type { Column } from "@/lib/db/schema";

export type SortState = { key: string; dir: "asc" | "desc" } | null;

export function TableHeader({
  columns,
  columnWidths,
  sort,
  onSortChange,
  allSelected,
  someSelected,
  onToggleAll,
}: {
  columns: Column[];
  columnWidths: Record<string, number>;
  sort: SortState;
  onSortChange: (key: string) => void;
  allSelected: boolean;
  someSelected: boolean;
  onToggleAll: () => void;
}) {
  const checkboxRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (checkboxRef.current) checkboxRef.current.indeterminate = !allSelected && someSelected;
  }, [allSelected, someSelected]);

  function icon(key: string) {
    if (sort?.key !== key) return <ChevronsUpDown className="h-3 w-3 text-neutral-300" />;
    return sort.dir === "asc" ? (
      <ArrowUp className="h-3 w-3 text-neutral-600" />
    ) : (
      <ArrowDown className="h-3 w-3 text-neutral-600" />
    );
  }

  return (
    <div className="flex border-b border-neutral-200 bg-neutral-50 text-xs font-medium uppercase tracking-wide text-neutral-500">
      <div className="flex w-8 shrink-0 items-center justify-center border-r border-neutral-100">
        <input
          ref={checkboxRef}
          type="checkbox"
          checked={allSelected}
          onChange={onToggleAll}
          className="h-3.5 w-3.5 rounded border-neutral-300"
        />
      </div>
      {columns.map((col) => (
        <button
          key={col.id}
          onClick={() => onSortChange(col.key)}
          style={{ width: columnWidths[col.key] }}
          className="flex shrink-0 items-center justify-between gap-1 border-r border-neutral-100 px-3 py-2 text-left hover:bg-neutral-100 last:border-r-0"
        >
          <span className="truncate">{col.label}</span>
          {icon(col.key)}
        </button>
      ))}
      <button
        onClick={() => onSortChange("__days_left__")}
        className="flex w-28 shrink-0 items-center justify-between gap-1 border-r border-neutral-100 px-3 py-2 text-left hover:bg-neutral-100"
      >
        Days Left {icon("__days_left__")}
      </button>
      <button
        onClick={() => onSortChange("__health__")}
        className="flex w-32 shrink-0 items-center justify-between gap-1 px-3 py-2 text-left hover:bg-neutral-100"
      >
        Health {icon("__health__")}
      </button>
      <div className="w-10 shrink-0" />
    </div>
  );
}
