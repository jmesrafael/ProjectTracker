import { notFound } from "next/navigation";
import { TopBar } from "@/components/TopBar";
import { ProjectView } from "@/components/project/ProjectView";
import { getColumnsForProject, getProjectById, getTasksForProject } from "@/lib/queries";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const project = await getProjectById(id);
  if (!project) notFound();

  const [columns, tasks] = await Promise.all([getColumnsForProject(id), getTasksForProject(id)]);

  return (
    <>
      <TopBar title="Project" />
      <ProjectView project={project} initialColumns={columns} initialTasks={tasks} />
    </>
  );
}
