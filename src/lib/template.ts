import type { ColumnType, SelectOption } from "@/lib/db/schema";

export type TemplateColumn = {
  key: string;
  label: string;
  type: ColumnType;
  options?: SelectOption[];
};

export const STATUS_OPTIONS: SelectOption[] = [
  { value: "not_started", label: "Not Started", color: "bg-neutral-500 text-white" },
  { value: "working_on_it", label: "Working on it", color: "bg-orange-500 text-white" },
  { value: "done", label: "Done", color: "bg-green-600 text-white" },
  { value: "blocked", label: "Blocked", color: "bg-red-600 text-white" },
  { value: "on_hold", label: "On Hold", color: "bg-yellow-400 text-yellow-950" },
];

export const PRIORITY_OPTIONS: SelectOption[] = [
  { value: "low", label: "Low", color: "bg-blue-600 text-white" },
  { value: "medium", label: "Medium", color: "bg-orange-500 text-white" },
  { value: "high", label: "High", color: "bg-red-600 text-white" },
];

export const ASSIGNEE_OPTIONS: SelectOption[] = [
  { value: "AM", label: "AM", color: "bg-purple-600 text-white" },
  { value: "AD", label: "AD", color: "bg-teal-600 text-white" },
  { value: "JR", label: "JR", color: "bg-pink-600 text-white" },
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
