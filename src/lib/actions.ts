"use server";

import { nanoid } from "nanoid";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { columns, projects, tasks } from "@/lib/db/schema";
import type { ColumnType, SelectOption } from "@/lib/db/schema";
import {
  BLANK_TEMPLATE_COLUMNS,
  DEFAULT_TEMPLATE_COLUMNS,
} from "@/lib/template";

function now() {
  return new Date().toISOString();
}

// ---------- Projects ----------

export async function createProject(input: {
  name: string;
  description?: string;
  template: "default" | "blank";
}) {
  const id = nanoid();
  const ts = now();
  await db.insert(projects).values({
    id,
    name: input.name,
    description: input.description ?? "",
    pinned: false,
    groups: ["To-Do"],
    createdAt: ts,
    updatedAt: ts,
  });

  const templateColumns =
    input.template === "default" ? DEFAULT_TEMPLATE_COLUMNS : BLANK_TEMPLATE_COLUMNS;

  await db.insert(columns).values(
    templateColumns.map((col, index) => ({
      id: nanoid(),
      projectId: id,
      key: col.key,
      label: col.label,
      type: col.type,
      options: col.options ?? null,
      order: index,
      visible: true,
    }))
  );

  revalidatePath("/projects");
  revalidatePath("/");
  return id;
}

export async function updateProject(
  id: string,
  data: Partial<{
    name: string;
    description: string;
    pinned: boolean;
    kanbanCardFields: string[] | null;
    theme: "neutral" | "green" | "blue" | "dark";
  }>
) {
  await db
    .update(projects)
    .set({ ...data, updatedAt: now() })
    .where(eq(projects.id, id));
  revalidatePath("/projects");
  revalidatePath("/");
  revalidatePath(`/projects/${id}`);
}

export async function togglePinProject(id: string, pinned: boolean) {
  await updateProject(id, { pinned });
}

export async function deleteProject(id: string) {
  await db.delete(tasks).where(eq(tasks.projectId, id));
  await db.delete(columns).where(eq(columns.projectId, id));
  await db.delete(projects).where(eq(projects.id, id));
  revalidatePath("/projects");
  revalidatePath("/");
}

export async function addGroup(projectId: string, groupName: string) {
  const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
  if (!project) return;
  const groups = project.groups ?? [];
  if (!groups.includes(groupName)) {
    await db
      .update(projects)
      .set({ groups: [...groups, groupName], updatedAt: now() })
      .where(eq(projects.id, projectId));
  }
  revalidatePath(`/projects/${projectId}`);
}

export async function renameGroup(projectId: string, oldName: string, newName: string) {
  const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
  if (!project) return;
  const groups = (project.groups ?? []).map((g) => (g === oldName ? newName : g));
  await db.update(projects).set({ groups, updatedAt: now() }).where(eq(projects.id, projectId));

  const groupTasks = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.projectId, projectId), eq(tasks.groupName, oldName)));
  for (const task of groupTasks) {
    await db.update(tasks).set({ groupName: newName }).where(eq(tasks.id, task.id));
  }
  revalidatePath(`/projects/${projectId}`);
}

export async function deleteGroup(projectId: string, groupName: string) {
  const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
  if (!project) return;
  const groups = (project.groups ?? []).filter((g) => g !== groupName);
  await db.update(projects).set({ groups, updatedAt: now() }).where(eq(projects.id, projectId));
  await db
    .delete(tasks)
    .where(and(eq(tasks.projectId, projectId), eq(tasks.groupName, groupName)));
  revalidatePath(`/projects/${projectId}`);
}

// ---------- Columns ----------

export async function createColumn(
  projectId: string,
  data: { label: string; type: ColumnType; options?: SelectOption[] }
) {
  const existing = await db.select().from(columns).where(eq(columns.projectId, projectId));
  const key = data.label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || nanoid(6);
  await db.insert(columns).values({
    id: nanoid(),
    projectId,
    key: `${key}_${nanoid(4)}`,
    label: data.label,
    type: data.type,
    options: data.options ?? null,
    order: existing.length,
    visible: true,
  });
  revalidatePath(`/projects/${projectId}`);
}

export async function updateColumn(
  id: string,
  data: Partial<{ label: string; type: ColumnType; options: SelectOption[]; visible: boolean; order: number }>
) {
  await db.update(columns).set(data).where(eq(columns.id, id));
  const [col] = await db.select().from(columns).where(eq(columns.id, id));
  if (col) revalidatePath(`/projects/${col.projectId}`);
}

export async function deleteColumn(id: string) {
  const [col] = await db.select().from(columns).where(eq(columns.id, id));
  if (!col) return;
  await db.delete(columns).where(eq(columns.id, id));
  revalidatePath(`/projects/${col.projectId}`);
}

export async function reorderColumns(projectId: string, orderedIds: string[]) {
  await Promise.all(
    orderedIds.map((id, index) => db.update(columns).set({ order: index }).where(eq(columns.id, id)))
  );
  revalidatePath(`/projects/${projectId}`);
}

// ---------- Tasks ----------

export async function createTask(
  projectId: string,
  groupName: string,
  values: Record<string, string | number | boolean | string[] | null> = {}
) {
  const existing = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.projectId, projectId), eq(tasks.groupName, groupName)));
  const id = nanoid();
  const ts = now();
  await db.insert(tasks).values({
    id,
    projectId,
    groupName,
    groupOrder: 0,
    order: existing.length,
    values,
    createdAt: ts,
    updatedAt: ts,
  });
  await db.update(projects).set({ updatedAt: ts }).where(eq(projects.id, projectId));
  revalidatePath(`/projects/${projectId}`);
  return id;
}

export async function updateTask(
  id: string,
  values: Record<string, string | number | boolean | string[] | null>
) {
  const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
  if (!task) return;
  const merged = { ...task.values, ...values };
  const ts = now();
  await db.update(tasks).set({ values: merged, updatedAt: ts }).where(eq(tasks.id, id));
  await db.update(projects).set({ updatedAt: ts }).where(eq(projects.id, task.projectId));
  revalidatePath(`/projects/${task.projectId}`);
  revalidatePath("/");
}

export async function reorderTasks(projectId: string, orderedIds: string[]) {
  await Promise.all(
    orderedIds.map((id, index) => db.update(tasks).set({ order: index }).where(eq(tasks.id, id)))
  );
  revalidatePath(`/projects/${projectId}`);
}

export async function moveTaskGroup(id: string, groupName: string) {
  const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
  if (!task) return;
  await db.update(tasks).set({ groupName, updatedAt: now() }).where(eq(tasks.id, id));
  revalidatePath(`/projects/${task.projectId}`);
}

export async function duplicateTask(id: string) {
  const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
  if (!task) return;
  const newId = nanoid();
  const ts = now();
  await db.insert(tasks).values({
    id: newId,
    projectId: task.projectId,
    groupName: task.groupName,
    groupOrder: task.groupOrder,
    order: task.order,
    values: task.values,
    createdAt: ts,
    updatedAt: ts,
  });
  revalidatePath(`/projects/${task.projectId}`);
  return newId;
}

export async function deleteTask(id: string) {
  const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
  if (!task) return;
  await db.delete(tasks).where(eq(tasks.id, id));
  revalidatePath(`/projects/${task.projectId}`);
  revalidatePath("/");
}

export async function bulkDeleteTasks(ids: string[]) {
  if (ids.length === 0) return;
  const [task] = await db.select().from(tasks).where(eq(tasks.id, ids[0]));
  await db.delete(tasks).where(inArray(tasks.id, ids));
  if (task) {
    revalidatePath(`/projects/${task.projectId}`);
    revalidatePath("/");
  }
}

export async function bulkUpdateTaskField(
  ids: string[],
  key: string,
  value: string | number | boolean | string[] | null
) {
  if (ids.length === 0) return;
  const rows = await db.select().from(tasks).where(inArray(tasks.id, ids));
  const ts = now();
  await Promise.all(
    rows.map((task) =>
      db
        .update(tasks)
        .set({ values: { ...task.values, [key]: value }, updatedAt: ts })
        .where(eq(tasks.id, task.id))
    )
  );
  if (rows[0]) {
    revalidatePath(`/projects/${rows[0].projectId}`);
    revalidatePath("/");
  }
}

export async function importTasksFromCsv(
  projectId: string,
  groupName: string,
  rows: Record<string, string | string[]>[]
) {
  const ts = now();
  const existing = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.projectId, projectId), eq(tasks.groupName, groupName)));
  let order = existing.length;
  for (const row of rows) {
    await db.insert(tasks).values({
      id: nanoid(),
      projectId,
      groupName,
      groupOrder: 0,
      order: order++,
      values: row,
      createdAt: ts,
      updatedAt: ts,
    });
  }
  await db.update(projects).set({ updatedAt: ts }).where(eq(projects.id, projectId));
  revalidatePath(`/projects/${projectId}`);
}
