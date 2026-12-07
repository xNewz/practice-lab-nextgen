"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";
import { logSystemEvent } from "@/lib/logger";
import { mapExamViolation, mapSubmission } from "@/lib/mappers";

export async function getExamViolationsAction(assignmentId: string) {
  const session = await getSession();
  if (!session || (session.role !== "TEACHER" && session.role !== "ADMIN")) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    const supabaseAdmin = createSupabaseAdminClient();

    const { data: assignmentRow } = await supabaseAdmin
      .from("assignments")
      .select("id, classroom_id, classroom:classrooms!assignments_classroom_id_fkey(teacher_id)")
      .eq("id", assignmentId)
      .maybeSingle();

    if (!assignmentRow) {
      return { success: false, error: "Not found" };
    }

    const classroomObj = Array.isArray((assignmentRow as any).classroom)
      ? (assignmentRow as any).classroom[0]
      : (assignmentRow as any).classroom;

    if (session.role === "TEACHER" && classroomObj?.teacher_id !== session.userId) {
      return { success: false, error: "Unauthorized" };
    }

    const [enrollCountRes, violationsRes, submissionsRes] = await Promise.all([
      supabaseAdmin
        .from("enrollments")
        .select("id", { count: "exact", head: true })
        .eq("classroom_id", assignmentRow.classroom_id),
      supabaseAdmin
        .from("exam_violations")
        .select("*, student:users!exam_violations_student_id_fkey(name, email)")
        .eq("assignment_id", assignmentId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabaseAdmin
        .from("submissions")
        .select("*, student:users!submissions_student_id_fkey(name, email)")
        .eq("assignment_id", assignmentId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    const violations = (violationsRes.data || []).map((v: any) => ({
      ...mapExamViolation(v)!,
      student: v.student || { name: "Unknown", email: "" },
    }));

    const submissions = (submissionsRes.data || []).map((s: any) => ({
      ...mapSubmission(s)!,
      student: s.student || { name: "Unknown", email: "" },
    }));

    return {
      success: true,
      data: {
        violations,
        submissions,
        totalStudents: enrollCountRes.count ?? 0,
      },
    };
  } catch (error) {
    console.error("Error fetching exam monitor data:", error);
    return { success: false, error: "Internal Server Error" };
  }
}

export async function sendExamWarningAction(
  assignmentId: string,
  studentId: string,
  message: string
) {
  const session = await getSession();
  if (!session || (session.role !== "TEACHER" && session.role !== "ADMIN")) {
    return { success: false, error: "Unauthorized" };
  }

  try {
    const supabaseAdmin = createSupabaseAdminClient();

    const { data: assignmentRow } = await supabaseAdmin
      .from("assignments")
      .select("id, title, classroom:classrooms!assignments_classroom_id_fkey(teacher_id)")
      .eq("id", assignmentId)
      .maybeSingle();

    if (!assignmentRow) {
      return { success: false, error: "Not found" };
    }

    const classroomObj = Array.isArray((assignmentRow as any).classroom)
      ? (assignmentRow as any).classroom[0]
      : (assignmentRow as any).classroom;

    if (session.role === "TEACHER" && classroomObj?.teacher_id !== session.userId) {
      return { success: false, error: "Unauthorized" };
    }

    const { data: violationRow, error } = await supabaseAdmin
      .from("exam_violations")
      .insert({
        assignment_id: assignmentId,
        student_id: studentId,
        type: "TEACHER_WARNING",
        details: message,
      })
      .select("*")
      .single();

    if (error) throw error;

    await logSystemEvent(
      "EXAM_WARNING",
      "SUCCESS",
      `ส่งคำเตือนการสอบใน "${assignmentRow.title}": ${message}`,
      session.userId
    );

    return { success: true, data: mapExamViolation(violationRow) };
  } catch (error) {
    console.error("Error sending exam warning:", error);
    return { success: false, error: "Internal Server Error" };
  }
}
