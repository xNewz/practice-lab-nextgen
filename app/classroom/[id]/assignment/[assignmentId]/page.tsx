import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { mapAssignment } from "@/lib/mappers";
import AssignmentQuiz from "./AssignmentQuiz";

export const dynamic = "force-dynamic";

interface AssignmentPageProps {
  params: Promise<{
    id: string;
    assignmentId: string;
  }>;
}

export default async function AssignmentPage({ params }: AssignmentPageProps) {
  const { id: classroomId, assignmentId } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabaseAdmin = createSupabaseAdminClient();

  const { data: assignmentRow } = await supabaseAdmin
    .from("assignments")
    .select("*")
    .eq("id", assignmentId)
    .maybeSingle();

  const assignment = mapAssignment(assignmentRow);

  if (!assignment || assignment.classroomId !== classroomId) {
    redirect(`/classroom/${classroomId}`);
  }

  if (
    assignment.dueDate &&
    new Date() > new Date(assignment.dueDate) &&
    !assignment.allowLate
  ) {
    redirect(`/classroom/${classroomId}`);
  }

  if (user.role === "TEACHER") {
    redirect(`/classroom/${classroomId}`);
  }

  const { data: enrollment } = await supabaseAdmin
    .from("enrollments")
    .select("id")
    .eq("user_id", user.id)
    .eq("classroom_id", classroomId)
    .maybeSingle();

  if (!enrollment) {
    redirect("/classroom");
  }

  const { data: existingSubmission } = await supabaseAdmin
    .from("submissions")
    .select("id")
    .eq("assignment_id", assignmentId)
    .eq("student_id", user.id)
    .limit(1)
    .maybeSingle();

  if (existingSubmission) {
    redirect(
      `/classroom/${classroomId}/assignment/${assignmentId}/submission/${existingSubmission.id}`
    );
  }

  return (
    <AssignmentQuiz
      classroomId={classroomId}
      userId={user.id}
      assignment={{
        id: assignment.id,
        title: assignment.title,
        description: assignment.description,
        bandType: assignment.bandType,
        assignmentType: assignment.assignmentType,
        questionCount: assignment.questionCount,
        questionMode: assignment.questionMode,
        isExam: assignment.isExam,
        multimeterMode: assignment.multimeterMode,
      }}
    />
  );
}
