import { TopBar } from "@/components/TopBar";
import { NewProjectModal } from "@/components/projects/NewProjectModal";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { getAllProjectsWithSummary } from "@/lib/queries";
import { FolderKanban } from "lucide-react";

export default async function ProjectsPage() {
  const summaries = await getAllProjectsWithSummary();

  return (
    <>
      <TopBar title="Projects" />
      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-neutral-900">Projects</h1>
          <NewProjectModal />
        </div>

        {summaries.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 py-20 text-center">
            <FolderKanban className="mb-3 h-8 w-8 text-neutral-300" />
            <p className="mb-1 text-sm font-medium text-neutral-700">No projects yet</p>
            <p className="text-sm text-neutral-400">Create your first project to get started.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {summaries.map((summary) => (
              <ProjectCard key={summary.project.id} summary={summary} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
