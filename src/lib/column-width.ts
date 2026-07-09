import type { Column, Task } from "@/lib/db/schema";

const CHAR_PX = 7;
const CELL_PADDING = 32;
const LONG_TEXT_THRESHOLD = 40;
const LONG_TEXT_WIDTH = 320;

const BASE_WIDTH: Record<Column["type"], number> = {
  checkbox: 56,
  date: 130,
  number: 90,
  percent: 140,
  select: 130,
  multi_select: 140,
  link: 170,
  text: 110,
};

const MAX_WIDTH: Record<Column["type"], number> = {
  checkbox: 56,
  date: 130,
  number: 140,
  percent: 140,
  select: 200,
  multi_select: 220,
  link: 260,
  text: 260,
};

function widthForLength(type: Column["type"], len: number): number {
  const base = BASE_WIDTH[type];
  const max = MAX_WIDTH[type];
  return Math.max(base, Math.min(len * CHAR_PX + CELL_PADDING, max));
}

export function computeColumnWidths(columns: Column[], tasks: Task[]): Record<string, number> {
  const widths: Record<string, number> = {};

  for (const col of columns) {
    if (col.type === "checkbox" || col.type === "date" || col.type === "number" || col.type === "percent") {
      widths[col.key] = BASE_WIDTH[col.type];
      continue;
    }

    if (col.type === "select" || col.type === "multi_select") {
      let maxLen = col.label.length;
      for (const opt of col.options ?? []) {
        if (opt.label.length > maxLen) maxLen = opt.label.length;
      }
      widths[col.key] = widthForLength(col.type, maxLen);
      continue;
    }

    if (col.type === "link") {
      widths[col.key] = BASE_WIDTH.link;
      continue;
    }

    // text
    let maxLen = col.label.length;
    let hasLongValue = false;
    for (const task of tasks) {
      const v = task.values?.[col.key];
      const str = Array.isArray(v) ? v.join(", ") : v == null ? "" : String(v);
      if (str.length > maxLen) maxLen = str.length;
      if (str.length > LONG_TEXT_THRESHOLD) hasLongValue = true;
    }
    widths[col.key] = hasLongValue ? LONG_TEXT_WIDTH : widthForLength("text", maxLen);
  }

  return widths;
}
