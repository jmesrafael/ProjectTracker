import { NextResponse } from "next/server";
import {
  getAllProjects,
  getColumnsForProject,
  getTasksForProject,
  isTaskDueSoon,
  isTaskOverdue,
  taskLabel,
} from "@/lib/queries";
import { computeDaysLeft } from "@/lib/derived";
import { STATUS_KEY, DUE_DATE_KEY } from "@/lib/template";
import type { NotificationTask, NotificationsPayload } from "@/lib/notifications";

export async function GET() {
  const projects = await getAllProjects();
  const overdue: NotificationTask[] = [];
  const dueSoon: NotificationTask[] = [];

  for (const project of projects) {
    const [cols, tasks] = await Promise.all([
      getColumnsForProject(project.id),
      getTasksForProject(project.id),
    ]);
    for (const task of tasks) {
      const entry: NotificationTask = {
        taskId: task.id,
        projectId: project.id,
        projectName: project.name,
        label: taskLabel(task, cols),
        dueDate: (task.values?.[DUE_DATE_KEY] as string) ?? null,
        daysLeft: computeDaysLeft(task.values?.[STATUS_KEY], task.values?.[DUE_DATE_KEY]),
      };
      if (isTaskOverdue(task)) overdue.push(entry);
      else if (isTaskDueSoon(task)) dueSoon.push(entry);
    }
  }

  const payload: NotificationsPayload = { overdue, dueSoon };
  return NextResponse.json(payload);
}
