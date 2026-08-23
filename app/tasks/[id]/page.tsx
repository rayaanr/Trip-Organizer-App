import { notFound } from "next/navigation";
import { getTask, listAllMembers, listResponsibilityGroupValues } from "@/app/tasks/actions";
import { TaskDetail } from "@/app/tasks/[id]/task-detail";

export default async function TaskDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [task, allMembers] = await Promise.all([getTask(id), listAllMembers()]);

  if (!task) notFound();

  const responsibilityGroups = await listResponsibilityGroupValues(task.sessionId);

  return <TaskDetail task={task} allMembers={allMembers} responsibilityGroups={responsibilityGroups} />;
}
