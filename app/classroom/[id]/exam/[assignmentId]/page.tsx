import { getSession } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { mapAssignment } from "@/lib/mappers";
import { redirect } from "next/navigation";
import ExamQuiz from "./ExamQuiz";

export default async function ExamPage({
  params,
}: {
  params: Promise<{ id: string; assignmentId: string }>;
}) {
  const { id, assignmentId } = await params;
  const session = await getSession();
  if (!session || session.role !== "LEARNER") {
    redirect("/login");
  }

  const supabaseAdmin = createSupabaseAdminClient();

  const { data: enrollment } = await supabaseAdmin
    .from("enrollments")
    .select("id")
    .eq("user_id", session.userId)
    .eq("classroom_id", id)
    .maybeSingle();

  if (!enrollment) {
    redirect("/classroom");
  }

  const { data: assignmentRow } = await supabaseAdmin
    .from("assignments")
    .select("*")
    .eq("id", assignmentId)
    .maybeSingle();

  const assignment = mapAssignment(assignmentRow);

  if (!assignment || !assignment.isExam || assignment.classroomId !== id) {
    redirect(`/classroom/${id}`);
  }

  const { data: existingSub } = await supabaseAdmin
    .from("submissions")
    .select("id")
    .eq("assignment_id", assignment.id)
    .eq("student_id", session.userId)
    .limit(1)
    .maybeSingle();

  if (existingSub) {
    redirect(
      `/classroom/${id}/assignment/${assignment.id}/submission/${existingSub.id}`
    );
  }

  return <ExamQuiz assignment={assignment as any} userId={session.userId} />;
}
