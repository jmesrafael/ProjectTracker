import type { Column, Task } from "@/lib/db/schema";

export type CellValue = string | number | boolean | string[] | null;

export type TaskWithValues = Task;

export const DAYS_LEFT_COLUMN = "__days_left__";
export const HEALTH_COLUMN = "__health__";

export type DisplayColumn =
  | Column
  | { id: typeof DAYS_LEFT_COLUMN; key: typeof DAYS_LEFT_COLUMN; label: string; type: "derived"; visible: true }
  | { id: typeof HEALTH_COLUMN; key: typeof HEALTH_COLUMN; label: string; type: "derived"; visible: true };
