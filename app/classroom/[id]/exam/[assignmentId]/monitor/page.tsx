import { getSession } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { mapAssignment } from "@/lib/mappers";
import { redirect } from "next/navigation";
import LiveMonitor from "./LiveMonitor";

export default async function ExamMonitorPage({
  params,
}: {
  params: Promise<{ id: string; assignmentId: string }>;
}) {
  const { assignmentId } = await params;
  const session = await getSession();
  if (!session || (session.role !== "TEACHER" && session.role !== "ADMIN")) {
    redirect("/login");
  }

  const supabaseAdmin = createSupabaseAdminClient();
  const { data: assignmentRow } = await supabaseAdmin
    .from("assignments")
    .select("*, classroom:classrooms!assignments_classroom_id_fkey(*)")
    .eq("id", assignmentId)
    .maybeSingle();

  const assignment = mapAssignment(assignmentRow);

  if (!assignment || !assignment.isExam) {
    redirect("/classroom");
  }

  if (
    session.role === "TEACHER" &&
    assignmentRow?.classroom?.teacher_id !== session.userId
  ) {
    redirect("/classroom");
  }

  return <LiveMonitor assignment={assignment} />;
}
