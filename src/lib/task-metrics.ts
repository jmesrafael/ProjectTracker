import { differenceInCalendarDays, parseISO, isValid } from "date-fns";
import type { Column, Task } from "@/lib/db/schema";
import { computeHealth, isDoneStatus } from "@/lib/derived";
import { STATUS_KEY, DUE_DATE_KEY } from "@/lib/template";

export function taskCompletionPercent(task: Task): number {
  const value = task.values?.["completion"];
  const status = task.values?.[STATUS_KEY];
  if (isDoneStatus(status)) return 100;
  if (typeof value === "number") return value;
  if (typeof value === "string" && value !== "" && !Number.isNaN(Number(value))) return Number(value);
  return 0;
}

export function projectCompletionPercent(projectTasks: Task[]): number {
  if (projectTasks.length === 0) return 0;
  const total = projectTasks.reduce((sum, t) => sum + taskCompletionPercent(t), 0);
  return Math.round(total / projectTasks.length);
}

export function isTaskOverdue(task: Task, today: Date = new Date()): boolean {
  const status = task.values?.[STATUS_KEY];
  const due = task.values?.[DUE_DATE_KEY];
  return computeHealth(status, due, today) === "Overdue";
}

export function isTaskDueSoon(task: Task, days = 2, today: Date = new Date()): boolean {
  const status = task.values?.[STATUS_KEY];
  if (isDoneStatus(status)) return false;
  const due = task.values?.[DUE_DATE_KEY];
  if (typeof due !== "string" || !due) return false;
  const parsed = parseISO(due);
  if (!isValid(parsed)) return false;
  const diff = differenceInCalendarDays(parsed, today);
  return diff >= 0 && diff <= days;
}

export function isTaskDueThisWeek(task: Task, today: Date = new Date()): boolean {
  return isTaskDueSoon(task, 7, today);
}

export function taskLabel(task: Task, cols: Column[]): string {
  const textCol = cols.find((c) => c.key === "task") ?? cols.find((c) => c.type === "text");
  if (textCol) {
    const value = task.values?.[textCol.key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return "Untitled task";
}
