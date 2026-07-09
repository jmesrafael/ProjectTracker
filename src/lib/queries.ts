import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { columns, projects, tasks } from "@/lib/db/schema";
import type { Column, Project, Task } from "@/lib/db/schema";

export {
  taskCompletionPercent,
  projectCompletionPercent,
  isTaskOverdue,
  isTaskDueSoon,
  isTaskDueThisWeek,
  taskLabel,
} from "@/lib/task-metrics";
import { isTaskOverdue, projectCompletionPercent } from "@/lib/task-metrics";

export async function getAllProjects(): Promise<Project[]> {
  return db.select().from(projects).orderBy(desc(projects.updatedAt));
}

export async function getProjectById(id: string): Promise<Project | null> {
  const [project] = await db.select().from(projects).where(eq(projects.id, id));
  return project ?? null;
}

export async function getColumnsForProject(projectId: string): Promise<Column[]> {
  const rows = await db.select().from(columns).where(eq(columns.projectId, projectId));
  return rows.sort((a, b) => a.order - b.order);
}

export async function getTasksForProject(projectId: string): Promise<Task[]> {
  return db.select().from(tasks).where(eq(tasks.projectId, projectId)).orderBy(asc(tasks.order));
}

export type ProjectSummary = {
  project: Project;
  taskCount: number;
  completion: number;
  overdueCount: number;
};

export async function getAllProjectsWithSummary(): Promise<ProjectSummary[]> {
  const allProjects = await getAllProjects();
  const summaries: ProjectSummary[] = [];
  for (const project of allProjects) {
    const projectTasks = await getTasksForProject(project.id);
    summaries.push({
      project,
      taskCount: projectTasks.length,
      completion: projectCompletionPercent(projectTasks),
      overdueCount: projectTasks.filter((t) => isTaskOverdue(t)).length,
    });
  }
  return summaries;
}
