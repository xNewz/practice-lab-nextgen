import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  mapAssignment,
  mapExamViolation,
  mapSubmission,
} from "@/lib/mappers";
import SubmissionReview from "./SubmissionReview";

export const dynamic = "force-dynamic";

interface SubmissionPageProps {
  params: Promise<{
    id: string;
    assignmentId: string;
    submissionId: string;
  }>;
}

export default async function SubmissionPage({ params }: SubmissionPageProps) {
  const { id: classroomId, assignmentId, submissionId } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabaseAdmin = createSupabaseAdminClient();

  const { data: submissionRow } = await supabaseAdmin
    .from("submissions")
    .select(
      "*, assignment:assignments!submissions_assignment_id_fkey(*, classroom:classrooms!assignments_classroom_id_fkey(*)), student:users!submissions_student_id_fkey(id, name, role)"
    )
    .eq("id", submissionId)
    .maybeSingle();

  if (!submissionRow || !submissionRow.assignment) {
    redirect(`/classroom/${classroomId}`);
  }

  const submission = mapSubmission(submissionRow)!;
  const assignment = mapAssignment(submissionRow.assignment)!;
  const classroomTeacherId = submissionRow.assignment.classroom?.teacher_id;

  if (
    submission.assignmentId !== assignmentId ||
    assignment.classroomId !== classroomId
  ) {
    redirect(`/classroom/${classroomId}`);
  }

  if (user.role === "TEACHER") {
    if (classroomTeacherId !== user.id) {
      redirect("/classroom");
    }
  } else if (user.role !== "ADMIN") {
    if (submission.studentId !== user.id) {
      redirect(`/classroom/${classroomId}`);
    }
  }

  let attempts: any[] = [];
  try {
    if (typeof submission.answers === "string") {
      attempts = JSON.parse(submission.answers);
    } else if (Array.isArray(submission.answers)) {
      attempts = submission.answers;
    }
  } catch (e) {
    console.error("Error parsing submission answers JSON:", e);
  }

  const isTeacherOrAdmin = user.role === "TEACHER" || user.role === "ADMIN";
  const showSolutions = isTeacherOrAdmin || assignment.showSolutions;

  let violations: any[] = [];
  if (assignment.isExam) {
    const { data: violationRows } = await supabaseAdmin
      .from("exam_violations")
      .select("*")
      .eq("assignment_id", assignmentId)
      .eq("student_id", submission.studentId)
      .order("created_at", { ascending: true });

    violations = (violationRows || []).map((v: any) => mapExamViolation(v)!);
  }

  return (
    <SubmissionReview
      classroomId={classroomId}
      assignment={{
        id: assignment.id,
        title: assignment.title,
        questionCount: assignment.questionCount,
        assignmentType: assignment.assignmentType,
        isExam: assignment.isExam,
      }}
      submission={{
        id: submission.id,
        score: submission.score,
        createdAt: submission.createdAt,
        violationCount: submission.violationCount,
        isAutoSubmitted: submission.isAutoSubmitted,
      }}
      attempts={attempts}
      showSolutions={showSolutions}
      violations={violations.map((v) => ({
        id: v.id,
        type: v.type,
        details: v.details,
        createdAt: v.createdAt,
      }))}
    />
  );
}
