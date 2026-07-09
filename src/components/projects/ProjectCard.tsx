"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Pin, PinOff, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { ProgressBar } from "@/components/ProgressBar";
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal";
import { togglePinProject, deleteProject } from "@/lib/actions";
import { formatDate } from "@/lib/derived";
import type { ProjectSummary } from "@/lib/queries";
import { getTheme } from "@/lib/theme";

export function ProjectCard({ summary }: { summary: ProjectSummary }) {
  const { project, taskCount, completion, overdueCount } = summary;
  const [isPending, startTransition] = useTransition();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const theme = getTheme(project.theme);
  const isThemed = (project.theme ?? "neutral") !== "neutral";

  function handlePinToggle(e: React.MouseEvent) {
    e.preventDefault();
    startTransition(async () => {
      await togglePinProject(project.id, !project.pinned);
      toast.success(project.pinned ? "Unpinned" : "Pinned");
    });
  }

  function handleDeleteClick(e: React.MouseEvent) {
    e.preventDefault();
    setConfirmingDelete(true);
  }

  function handleDeleteConfirmed() {
    setConfirmingDelete(false);
    startTransition(async () => {
      await deleteProject(project.id);
      toast.success("Project deleted");
    });
  }

  return (
    <Link
      href={`/projects/${project.id}`}
      className={`group relative flex flex-col rounded-2xl border bg-white p-4 shadow-sm transition hover:shadow-md ${
        isThemed ? `border-neutral-200 border-l-4 ${theme.tabActiveBorder}` : "border-neutral-200"
      }`}
    >
      <div className="mb-1 flex items-start justify-between gap-2">
        <span className="truncate font-medium text-neutral-900">{project.name}</span>
        <div className="flex shrink-0 items-center gap-1 opacity-0 transition group-hover:opacity-100">
          <button
            onClick={handlePinToggle}
            disabled={isPending}
            className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
            title={project.pinned ? "Unpin" : "Pin"}
          >
            {project.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
          </button>
          <button
            onClick={handleDeleteClick}
            disabled={isPending}
            className="rounded-md p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600"
            title="Delete"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
      {confirmingDelete && (
        <div onClick={(e) => e.stopPropagation()}>
          <ConfirmDeleteModal
            title="Delete project"
            description={`This permanently removes "${project.name}" and all of its tasks. This cannot be undone.`}
            confirmText={`Delete ${project.name}`}
            onConfirm={handleDeleteConfirmed}
            onClose={() => setConfirmingDelete(false)}
            theme={theme}
          />
        </div>
      )}
      {project.description && (
        <p className="mb-3 line-clamp-2 text-sm text-neutral-500">{project.description}</p>
      )}
      <ProgressBar value={completion} className="mb-2" barClassName={isThemed ? theme.accentBg : "bg-neutral-900"} />
      <div className="flex items-center justify-between text-xs text-neutral-500">
        <span>{completion}% complete</span>
        <span>{taskCount} tasks</span>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-neutral-100 pt-2 text-xs text-neutral-400">
        <span>Updated {formatDate(project.updatedAt)}</span>
        {overdueCount > 0 && (
          <span className="rounded-full bg-red-100 px-2 py-0.5 font-medium text-red-700">
            {overdueCount} overdue
          </span>
        )}
      </div>
      {project.pinned && (
        <Pin className="absolute right-3 top-3 h-3 w-3 text-neutral-300 group-hover:hidden" />
      )}
    </Link>
  );
}
