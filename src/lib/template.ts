import type { ColumnType, SelectOption } from "@/lib/db/schema";

export type TemplateColumn = {
  key: string;
  label: string;
  type: ColumnType;
  options?: SelectOption[];
};

export const STATUS_OPTIONS: SelectOption[] = [
  { value: "not_started", label: "Not Started", color: "bg-neutral-200 text-neutral-700" },
  { value: "working_on_it", label: "Working on it", color: "bg-orange-100 text-orange-700" },
  { value: "done", label: "Done", color: "bg-green-100 text-green-700" },
  { value: "blocked", label: "Blocked", color: "bg-red-100 text-red-700" },
  { value: "on_hold", label: "On Hold", color: "bg-yellow-100 text-yellow-700" },
];

export const PRIORITY_OPTIONS: SelectOption[] = [
  { value: "low", label: "Low", color: "bg-blue-100 text-blue-700" },
  { value: "medium", label: "Medium", color: "bg-orange-100 text-orange-700" },
  { value: "high", label: "High", color: "bg-red-100 text-red-700" },
];

export const ASSIGNEE_OPTIONS: SelectOption[] = [
  { value: "AM", label: "AM", color: "bg-purple-100 text-purple-700" },
  { value: "AD", label: "AD", color: "bg-teal-100 text-teal-700" },
  { value: "JR", label: "JR", color: "bg-pink-100 text-pink-700" },
];

// Backwards-compat alias (older code / data referenced "OWNER_OPTIONS").
export const OWNER_OPTIONS = ASSIGNEE_OPTIONS;

// Lean, standard project-tracker default.
export const DEFAULT_TEMPLATE_COLUMNS: TemplateColumn[] = [
  { key: "task", label: "Task", type: "text" },
  { key: "assignee", label: "Assignee", type: "multi_select", options: ASSIGNEE_OPTIONS },
  { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
  { key: "priority", label: "Priority", type: "select", options: PRIORITY_OPTIONS },
  { key: "due_date", label: "Due Date", type: "date" },
  { key: "notes", label: "Notes", type: "text" },
];

export const BLANK_TEMPLATE_COLUMNS: TemplateColumn[] = [
  { key: "task", label: "Task Name", type: "text" },
  { key: "status", label: "Status", type: "select", options: STATUS_OPTIONS },
];

export const STATUS_KEY = "status";
export const DUE_DATE_KEY = "due_date";
export const ASSIGNEE_KEY = "assignee";
