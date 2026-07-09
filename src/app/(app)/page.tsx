import Link from "next/link";
import { AlertTriangle, Clock, ListChecks, Percent, Pin, Activity } from "lucide-react";
import { TopBar } from "@/components/TopBar";
import { ProgressBar } from "@/components/ProgressBar";
import {
  getAllProjects,
  getColumnsForProject,
  getTasksForProject,
  isTaskDueSoon,
  isTaskOverdue,
  projectCompletionPercent,
  taskCompletionPercent,
  taskLabel,
} from "@/lib/queries";
import { computeDaysLeft, formatDate } from "@/lib/derived";
import { STATUS_KEY, DUE_DATE_KEY } from "@/lib/template";
import type { Task } from "@/lib/db/schema";

export default async function DashboardPage() {
  const projects = await getAllProjects();

  const perProject = await Promise.all(
    projects.map(async (project) => {
      const [cols, projectTasks] = await Promise.all([
        getColumnsForProject(project.id),
        getTasksForProject(project.id),
      ]);
      return { project, cols, tasks: projectTasks };
    })
  );

  const allTaskCount = perProject.reduce((sum, p) => sum + p.tasks.length, 0);
  const overallCompletion =
    allTaskCount === 0
      ? 0
      : Math.round(
          perProject.reduce(
            (sum, p) => sum + p.tasks.reduce((s, t) => s + taskCompletionPercent(t), 0),
            0
          ) / allTaskCount
        );

  type Entry = { task: Task; projectId: string; projectName: string; label: string };
  const overdue: Entry[] = [];
  const dueSoon: Entry[] = [];
  const recentlyUpdated: Entry[] = [];

  for (const { project, cols, tasks } of perProject) {
    for (const task of tasks) {
      const entry = {
        task,
        projectId: project.id,
        projectName: project.name,
        label: taskLabel(task, cols),
      };
      if (isTaskOverdue(task)) overdue.push(entry);
      else if (isTaskDueSoon(task, 3)) dueSoon.push(entry);
      recentlyUpdated.push(entry);
    }
  }

  overdue.sort((a, b) => a.task.updatedAt < b.task.updatedAt ? 1 : -1);
  dueSoon.sort((a, b) =>
    String(a.task.values?.[DUE_DATE_KEY] ?? "").localeCompare(String(b.task.values?.[DUE_DATE_KEY] ?? ""))
  );
  recentlyUpdated.sort((a, b) => (a.task.updatedAt < b.task.updatedAt ? 1 : -1));

  const dueThisWeekCount = perProject.reduce(
    (sum, p) => sum + p.tasks.filter((t) => isTaskDueSoon(t, 7)).length,
    0
  );

  const pinnedProjects = perProject.filter((p) => p.project.pinned);

  const statCards = [
    { label: "Total Tasks", value: allTaskCount, icon: ListChecks, tone: "text-neutral-900" },
    { label: "Overdue", value: overdue.length, icon: AlertTriangle, tone: "text-red-600" },
    { label: "Due This Week", value: dueThisWeekCount, icon: Clock, tone: "text-amber-600" },
    { label: "Completion", value: `${overallCompletion}%`, icon: Percent, tone: "text-green-600" },
  ];

  return (
    <>
      <TopBar title="Dashboard" />
      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        <h1 className="mb-6 text-xl font-semibold text-neutral-900">Dashboard</h1>

        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {statCards.map((card) => (
            <div key={card.label} className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wide text-neutral-400">
                  {card.label}
                </span>
                <card.icon className={`h-4 w-4 ${card.tone}`} />
              </div>
              <div className="text-2xl font-semibold text-neutral-900">{card.value}</div>
            </div>
          ))}
        </div>

        {pinnedProjects.length > 0 && (
          <div className="mb-8">
            <div className="mb-3 flex items-center gap-1.5 text-sm font-medium text-neutral-700">
              <Pin className="h-4 w-4" /> Pinned Projects
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {pinnedProjects.map(({ project, tasks }) => {
                const completion = projectCompletionPercent(tasks);
                return (
                  <Link
                    key={project.id}
                    href={`/projects/${project.id}`}
                    className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm transition hover:shadow-md"
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span className="truncate text-sm font-medium text-neutral-900">
                        {project.name}
                      </span>
                      <span className="text-xs text-neutral-400">{tasks.length} tasks</span>
                    </div>
                    <ProgressBar value={completion} className="mb-1.5" />
                    <span className="text-xs text-neutral-500">{completion}% complete</span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
            <div className="flex items-center gap-1.5 border-b border-neutral-100 px-4 py-3 text-sm font-medium text-neutral-700">
              <AlertTriangle className="h-4 w-4 text-red-500" /> Overdue ({overdue.length})
            </div>
            <div className="max-h-80 overflow-y-auto">
              {overdue.length === 0 && (
                <div className="px-4 py-6 text-center text-sm text-neutral-400">Nothing overdue.</div>
              )}
              {overdue.map(({ task, projectId, projectName, label }) => (
                <Link
                  key={task.id}
                  href={`/projects/${projectId}`}
                  className="flex items-center justify-between border-b border-neutral-50 px-4 py-2.5 text-sm hover:bg-neutral-50"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-neutral-800">{label}</div>
                    <div className="truncate text-xs text-neutral-500">{projectName}</div>
                  </div>
                  <span className="ml-2 shrink-0 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                    {computeDaysLeft(task.values?.[STATUS_KEY], task.values?.[DUE_DATE_KEY])}d
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-200 bg-white shadow-sm">
            <div className="flex items-center gap-1.5 border-b border-neutral-100 px-4 py-3 text-sm font-medium text-neutral-700">
              <Clock className="h-4 w-4 text-amber-500" /> Due Soon ({dueSoon.length})
            </div>
            <div className="max-h-80 overflow-y-auto">
              {dueSoon.length === 0 && (
                <div className="px-4 py-6 text-center text-sm text-neutral-400">Nothing due soon.</div>
              )}
              {dueSoon.map(({ task, projectId, projectName, label }) => (
                <Link
                  key={task.id}
                  href={`/projects/${projectId}`}
                  className="flex items-center justify-between border-b border-neutral-50 px-4 py-2.5 text-sm hover:bg-neutral-50"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-neutral-800">{label}</div>
                    <div className="truncate text-xs text-neutral-500">{projectName}</div>
                  </div>
                  <span className="ml-2 shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                    {computeDaysLeft(task.values?.[STATUS_KEY], task.values?.[DUE_DATE_KEY])}d
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-neutral-200 bg-white shadow-sm">
          <div className="flex items-center gap-1.5 border-b border-neutral-100 px-4 py-3 text-sm font-medium text-neutral-700">
            <Activity className="h-4 w-4 text-neutral-500" /> Recent Activity
          </div>
          <div className="max-h-80 overflow-y-auto">
            {recentlyUpdated.length === 0 && (
              <div className="px-4 py-6 text-center text-sm text-neutral-400">No activity yet.</div>
            )}
            {recentlyUpdated.slice(0, 15).map(({ task, projectId, projectName, label }) => (
              <Link
                key={task.id}
                href={`/projects/${projectId}`}
                className="flex items-center justify-between border-b border-neutral-50 px-4 py-2.5 text-sm hover:bg-neutral-50"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium text-neutral-800">{label}</div>
                  <div className="truncate text-xs text-neutral-500">{projectName}</div>
                </div>
                <span className="ml-2 shrink-0 text-xs text-neutral-400">
                  {formatDate(task.updatedAt)}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
