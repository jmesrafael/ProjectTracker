import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const projects = sqliteTable("projects", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  pinned: integer("pinned", { mode: "boolean" }).notNull().default(false),
  groups: text("groups", { mode: "json" }).$type<string[]>().notNull().default(["To-Do"]),
  kanbanCardFields: text("kanban_card_fields", { mode: "json" }).$type<string[] | null>(),
  theme: text("theme").$type<"neutral" | "green" | "blue" | "dark">().notNull().default("neutral"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export type ColumnType =
  | "text"
  | "number"
  | "date"
  | "select"
  | "multi_select"
  | "checkbox"
  | "link"
  | "percent";

export type SelectOption = {
  value: string;
  label: string;
  color: string;
};

export const columns = sqliteTable("columns", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  key: text("key").notNull(),
  label: text("label").notNull(),
  type: text("type").$type<ColumnType>().notNull(),
  options: text("options", { mode: "json" }).$type<SelectOption[]>(),
  order: integer("order").notNull().default(0),
  visible: integer("visible", { mode: "boolean" }).notNull().default(true),
});

export const tasks = sqliteTable("tasks", {
  id: text("id").primaryKey(),
  projectId: text("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  groupName: text("group_name").notNull().default("To-Do"),
  groupOrder: integer("group_order").notNull().default(0),
  order: integer("order").notNull().default(0),
  values: text("values", { mode: "json" }).$type<Record<string, string | number | boolean | string[] | null>>().notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export type Project = typeof projects.$inferSelect;
export type Column = typeof columns.$inferSelect;
export type Task = typeof tasks.$inferSelect;
