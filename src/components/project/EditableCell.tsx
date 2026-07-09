"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import type { Column } from "@/lib/db/schema";
import { ColumnBadge } from "./ColumnBadge";
import { Popover } from "./Popover";
import { TextEditModal } from "./TextEditModal";
import type { CellValue } from "./types";
import { THEMES, type ThemeTokens } from "@/lib/theme";

export function EditableCell({
  column,
  value,
  theme = THEMES.neutral,
  onSave,
}: {
  column: Column;
  value: CellValue;
  theme?: ThemeTokens;
  onSave: (value: CellValue) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<CellValue>(value);
  const [prevValue, setPrevValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const anchorRef = useRef<HTMLButtonElement>(null);

  if (value !== prevValue) {
    setPrevValue(value);
    setDraft(value);
  }

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  function commit(newValue: CellValue) {
    setEditing(false);
    if (newValue !== value) onSave(newValue);
  }

  if (column.type === "checkbox") {
    return (
      <div className="flex h-full items-center px-3 py-2">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onSave(e.target.checked)}
          className="h-4 w-4 rounded border-neutral-300"
        />
      </div>
    );
  }

  if (column.type === "select") {
    const options = column.options ?? [];
    const current = options.find((o) => o.value === value);
    return (
      <div className="h-full">
        <button
          ref={anchorRef}
          onClick={() => setEditing((v) => !v)}
          className="flex h-full w-full items-center px-3 py-2 text-left"
        >
          <ColumnBadge option={current} />
        </button>
        {editing && (
          <Popover anchorRef={anchorRef} onClose={() => setEditing(false)} minWidth={160}>
            <button
              onClick={() => commit(null)}
              className="block w-full rounded-md px-2 py-1.5 text-left text-xs text-neutral-400 hover:bg-neutral-50"
            >
              Clear
            </button>
            {options.map((opt) => (
              <button
                key={opt.value}
                onClick={() => commit(opt.value)}
                className="flex w-full items-center rounded-md px-2 py-1.5 hover:bg-neutral-50"
              >
                <ColumnBadge option={opt} />
              </button>
            ))}
          </Popover>
        )}
      </div>
    );
  }

  if (column.type === "multi_select") {
    const options = column.options ?? [];
    const selected = Array.isArray(value) ? value : [];
    const selectedOptions = options.filter((o) => selected.includes(o.value));

    function toggle(optValue: string) {
      const next = selected.includes(optValue)
        ? selected.filter((v) => v !== optValue)
        : [...selected, optValue];
      onSave(next.length ? next : null);
    }

    return (
      <div className="h-full">
        <button
          ref={anchorRef}
          onClick={() => setEditing((v) => !v)}
          className="flex h-full w-full flex-wrap items-center gap-1 px-3 py-2 text-left"
        >
          {selectedOptions.length === 0 ? (
            <span className="text-xs text-neutral-400">—</span>
          ) : (
            selectedOptions.map((opt) => <ColumnBadge key={opt.value} option={opt} />)
          )}
        </button>
        {editing && (
          <Popover anchorRef={anchorRef} onClose={() => setEditing(false)} minWidth={176}>
            {options.map((opt) => (
              <button
                key={opt.value}
                onClick={() => toggle(opt.value)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 hover:bg-neutral-50"
              >
                <input type="checkbox" readOnly checked={selected.includes(opt.value)} className="h-3.5 w-3.5" />
                <ColumnBadge option={opt} />
              </button>
            ))}
          </Popover>
        )}
      </div>
    );
  }

  if (column.type === "link") {
    if (!editing) {
      return (
        <button
          onClick={() => setEditing(true)}
          className="flex h-full w-full items-center gap-1 px-3 py-2 text-left text-sm"
        >
          {value ? (
            <a
              href={String(value)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-1 truncate text-blue-600 hover:underline"
            >
              <ExternalLink className="h-3 w-3 shrink-0" />
              <span className="truncate">{String(value)}</span>
            </a>
          ) : (
            <span className="text-neutral-300">Add link</span>
          )}
        </button>
      );
    }
    return (
      <input
        ref={inputRef}
        defaultValue={String(draft ?? "")}
        onBlur={(e) => commit(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setEditing(false);
        }}
        placeholder="https://..."
        className="h-full w-full border-0 px-3 py-2 text-sm outline-none ring-2 ring-neutral-300"
      />
    );
  }

  if (column.type === "percent") {
    if (!editing) {
      const num = typeof value === "number" ? value : Number(value) || 0;
      return (
        <button
          onClick={() => setEditing(true)}
          className="flex h-full w-full items-center gap-2 px-3 py-2 text-left text-sm"
        >
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-100">
            <div className="h-full rounded-full bg-neutral-900" style={{ width: `${Math.max(0, Math.min(100, num))}%` }} />
          </div>
          <span className="w-9 shrink-0 text-xs text-neutral-500">{num}%</span>
        </button>
      );
    }
    return (
      <input
        ref={inputRef}
        type="number"
        min={0}
        max={100}
        defaultValue={String(draft ?? 0)}
        onBlur={(e) => commit(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setEditing(false);
        }}
        className="h-full w-full border-0 px-3 py-2 text-sm outline-none ring-2 ring-neutral-300"
      />
    );
  }

  if (column.type === "number") {
    if (!editing) {
      return (
        <button onClick={() => setEditing(true)} className="flex h-full w-full items-center px-3 py-2 text-left text-sm">
          {value === null || value === "" ? <span className="text-neutral-300">—</span> : String(value)}
        </button>
      );
    }
    return (
      <input
        ref={inputRef}
        type="number"
        defaultValue={String(draft ?? "")}
        onBlur={(e) => commit(e.target.value === "" ? null : Number(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setEditing(false);
        }}
        className="h-full w-full border-0 px-3 py-2 text-sm outline-none ring-2 ring-neutral-300"
      />
    );
  }

  if (column.type === "date") {
    if (!editing) {
      return (
        <button onClick={() => setEditing(true)} className="flex h-full w-full items-center px-3 py-2 text-left text-sm">
          {value ? String(value) : <span className="text-neutral-300">—</span>}
        </button>
      );
    }
    return (
      <input
        ref={inputRef}
        type="date"
        defaultValue={String(draft ?? "")}
        onBlur={(e) => commit(e.target.value || null)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setEditing(false);
        }}
        className="h-full w-full border-0 px-3 py-2 text-sm outline-none ring-2 ring-neutral-300"
      />
    );
  }

  // text (default) — opens a modal for comfortable reading/editing of longer content
  return (
    <>
      <button onClick={() => setEditing(true)} className={`flex h-full w-full items-center px-3 py-2 text-left text-sm ${theme.textPrimary}`}>
        {value ? (
          <span className="truncate">{String(value)}</span>
        ) : (
          <span className="text-neutral-400">—</span>
        )}
      </button>
      {editing && (
        <TextEditModal
          label={column.label}
          value={String(value ?? "")}
          theme={theme}
          onSave={(v) => commit(v || null)}
          onClose={() => setEditing(false)}
        />
      )}
    </>
  );
}
