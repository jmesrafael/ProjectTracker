import { differenceInCalendarDays, parseISO, isValid, format } from "date-fns";

export function formatDate(value: string | Date): string {
  const date = typeof value === "string" ? parseISO(value) : value;
  if (!isValid(date)) return "";
  return format(date, "MMM d, yyyy");
}

export type Health = "Done" | "No due date" | "Overdue" | "On Track";

function parseDate(value: unknown): Date | null {
  if (typeof value !== "string" || !value) return null;
  const parsed = parseISO(value);
  return isValid(parsed) ? parsed : null;
}

export function isDoneStatus(status: unknown): boolean {
  return typeof status === "string" && status.toLowerCase() === "done";
}

export function computeDaysLeft(
  status: unknown,
  dueDate: unknown,
  today: Date = new Date()
): string {
  if (isDoneStatus(status)) return "Done";
  const due = parseDate(dueDate);
  if (!due) return "No due date";
  const diff = differenceInCalendarDays(due, today);
  return String(diff);
}

export function computeHealth(
  status: unknown,
  dueDate: unknown,
  today: Date = new Date()
): Health {
  if (isDoneStatus(status)) return "Done";
  const due = parseDate(dueDate);
  if (!due) return "No due date";
  const diff = differenceInCalendarDays(due, today);
  if (diff < 0) return "Overdue";
  return "On Track";
}

export const HEALTH_COLORS: Record<Health, string> = {
  Done: "bg-green-600 text-white",
  "No due date": "bg-neutral-200 text-neutral-600",
  Overdue: "bg-red-600 text-white",
  "On Track": "bg-blue-600 text-white",
};
