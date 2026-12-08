"use server";

import { revalidatePath, revalidateTag, updateTag } from "next/cache";
import { getSession } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { logSystemEvent } from "@/lib/logger";
import { generateSeededQuestions } from "@/lib/seededQuestions";
import {
  parseTextAnswer,
  isReverseBandAnswerCorrect,
  formatBandNamesTh,
} from "@/lib/resistor";
import { parseMultimeterAnswer } from "@/lib/multimeter";
import { sendAssignmentNotification } from "@/lib/email";
import { mapAssignment, mapClassroom, mapSubmission } from "@/lib/mappers";

export type ActionResponse = {
  success: boolean;
  error?: string;
  data?: any;
};

function generateClassCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function createClassroomAction(
  prevState: any,
  formData: FormData
): Promise<ActionResponse> {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") {
    return { success: false, error: "ไม่มีสิทธิ์ในการดำเนินการนี้ (เฉพาะผู้สอนเท่านั้น)" };
  }

  const name = (formData.get("name") as string)?.trim();
  const description = formData.get("description") as string;

  if (!name || name.length < 2) {
    return { success: false, error: "ชื่อห้องเรียนต้องมีตัวอักษรอย่างน้อย 2 ตัว" };
  }

  try {
    const supabaseAdmin = createSupabaseAdminClient();

    let code = "";
    let codeExists = true;
    while (codeExists) {
      code = generateClassCode();
      const { data: existing } = await supabaseAdmin
        .from("classrooms")
        .select("id")
        .eq("code", code)
        .maybeSingle();
      if (!existing) codeExists = false;
    }

    const { data: classroom, error } = await supabaseAdmin
      .from("classrooms")
      .insert({
        name,
        description: description || null,
        code,
        teacher_id: session.userId,
      })
      .select("*")
      .single();

    if (error) throw error;

    await logSystemEvent(
      "CREATE_CLASSROOM",
      "SUCCESS",
      `สร้างห้องเรียน "${name}" (รหัส: ${code}) สำเร็จ`,
      session.userId
    );

    updateTag(`user-classrooms-${session.userId}`);
    revalidatePath("/classroom");
    return { success: true, data: mapClassroom(classroom) };
  } catch (error) {
    console.error("Create classroom error:", error);
    await logSystemEvent(
      "CREATE_CLASSROOM",
      "ERROR",
      `เกิดข้อผิดพลาดในการสร้างห้องเรียน: ${error instanceof Error ? error.message : "Unknown error"}`,
      session.userId
    );
    return { success: false, error: "ไม่สามารถสร้างห้องเรียนได้เนื่องจากข้อผิดพลาดภายในระบบ" };
  }
}

export async function joinClassroomAction(
  prevState: any,
  formData: FormData
): Promise<ActionResponse> {
  const session = await getSession();
  if (!session || session.role !== "LEARNER") {
    return { success: false, error: "ไม่มีสิทธิ์ในการดำเนินการนี้ (เฉพาะผู้เรียนเท่านั้น)" };
  }

  const codeInput = formData.get("code") as string;
  if (!codeInput) {
    return { success: false, error: "กรุณากรอกรหัสห้องเรียน" };
  }

  const code = codeInput.trim().toUpperCase();

  try {
    const supabaseAdmin = createSupabaseAdminClient();

    const { data: classroom } = await supabaseAdmin
      .from("classrooms")
      .select("*")
      .eq("code", code)
      .maybeSingle();

    if (!classroom) {
      return { success: false, error: "ไม่พบห้องเรียนตามรหัสที่ระบุ กรุณาตรวจสอบรหัสอีกครั้ง" };
    }

    const { data: existingEnrollment } = await supabaseAdmin
      .from("enrollments")
      .select("id")
      .eq("user_id", session.userId)
      .eq("classroom_id", classroom.id)
      .maybeSingle();

    if (existingEnrollment) {
      return {
        success: true,
        error: "คุณเข้าร่วมห้องเรียนนี้อยู่แล้ว",
        data: mapClassroom(classroom),
      };
    }

    const { error } = await supabaseAdmin.from("enrollments").insert({
      user_id: session.userId,
      classroom_id: classroom.id,
    });

    if (error) throw error;

    await logSystemEvent(
      "JOIN_CLASSROOM",
      "SUCCESS",
      `เข้าร่วมห้องเรียน "${classroom.name}" สำเร็จ`,
      session.userId
    );

    updateTag(`user-classrooms-${session.userId}`);
    revalidatePath("/classroom");
    return { success: true, data: mapClassroom(classroom) };
  } catch (error) {
    console.error("Join classroom error:", error);
    await logSystemEvent(
      "JOIN_CLASSROOM",
      "ERROR",
      `เกิดข้อผิดพลาดขณะเข้าร่วมห้องเรียน: ${error instanceof Error ? error.message : "Unknown error"}`,
      session.userId
    );
    return { success: false, error: "ไม่สามารถเข้าร่วมห้องเรียนได้เนื่องจากข้อผิดพลาดภายในระบบ" };
  }
}

export async function createAssignmentAction(
  prevState: any,
  formData: FormData
): Promise<ActionResponse> {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") {
    return { success: false, error: "ไม่มีสิทธิ์ในการดำเนินการนี้ (เฉพาะผู้สอนเท่านั้น)" };
  }

  const title = (formData.get("title") as string)?.trim();
  const description = formData.get("description") as string;
  const bandType = formData.get("bandType") as string;
  const assignmentType = (formData.get("assignmentType") as string) || "RESISTOR";
  const questionCountStr = formData.get("questionCount") as string;
  const classroomId = formData.get("classroomId") as string;
  const dueDateStr = formData.get("dueDate") as string;
  const allowLateStr = formData.get("allowLate") as string;
  const multimeterMode = (formData.get("multimeterMode") as string) || "ALL";

  if (!title || title.length < 2) {
    return { success: false, error: "กรุณากรอกหัวข้อแบบฝึกหัดอย่างน้อย 2 ตัวอักษร" };
  }
  if (bandType !== "4" && bandType !== "5") {
    return { success: false, error: "รูปแบบแถบสีไม่ถูกต้อง" };
  }
  const questionCount = parseInt(questionCountStr, 10);
  if (isNaN(questionCount) || questionCount < 1 || questionCount > 50) {
    return { success: false, error: "จำนวนข้อไม่ถูกต้อง (กำหนดได้ 1-50 ข้อ)" };
  }

  let dueDate: Date | null = null;
  if (dueDateStr && dueDateStr.trim() !== "") {
    const localDateStr =
      dueDateStr.includes("T") && !dueDateStr.includes("Z") && !dueDateStr.includes("+")
        ? `${dueDateStr}:00+07:00`
        : dueDateStr;
    dueDate = new Date(localDateStr);
    if (isNaN(dueDate.getTime())) {
      return { success: false, error: "วันกำหนดส่งไม่ถูกต้อง" };
    }
  }

  const allowLate = allowLateStr === "true" || allowLateStr === "on";

  const isExamStr = formData.get("isExam") as string;
  const timeLimitStr = formData.get("timeLimit") as string;
  const allowMobileStr = formData.get("allowMobile") as string;
  const showSolutionsStr = formData.get("showSolutions") as string;
  const questionMode = (formData.get("questionMode") as string) || "INPUT";

  const isExam = isExamStr === "true" || isExamStr === "on";
  let timeLimit: number | null = null;
  if (isExam && timeLimitStr && timeLimitStr.trim() !== "") {
    timeLimit = parseInt(timeLimitStr, 10);
    if (isNaN(timeLimit) || timeLimit < 1) timeLimit = null;
  }
  const allowMobile = !isExam || allowMobileStr === "true" || allowMobileStr === "on";
  const showSolutions = !isExam || showSolutionsStr === "true" || showSolutionsStr === "on";

  try {
    const supabaseAdmin = createSupabaseAdminClient();

    const { data: classroom } = await supabaseAdmin
      .from("classrooms")
      .select("id")
      .eq("id", classroomId)
      .eq("teacher_id", session.userId)
      .maybeSingle();

    if (!classroom) {
      return { success: false, error: "ไม่พบห้องเรียนนี้หรือคุณไม่มีสิทธิ์ในการสร้างการบ้านในห้องนี้" };
    }

    const { data: assignmentRow, error } = await supabaseAdmin
      .from("assignments")
      .insert({
        title,
        description: description || null,
        band_type: bandType,
        assignment_type: assignmentType,
        question_count: questionCount,
        due_date: dueDate ? dueDate.toISOString() : null,
        allow_late: allowLate,
        is_exam: isExam,
        time_limit: timeLimit,
        allow_mobile: allowMobile,
        show_solutions: showSolutions,
        question_mode: questionMode,
        multimeter_mode: multimeterMode,
        classroom_id: classroomId,
      })
      .select("*")
      .single();

    if (error) throw error;
    const assignment = mapAssignment(assignmentRow)!;

    const examText = isExam ? " (โหมดสอบ)" : "";
    await logSystemEvent(
      "CREATE_ASSIGNMENT",
      "SUCCESS",
      `สร้างแบบฝึกหัด "${title}"${examText} ในห้องเรียนสำเร็จ`,
      session.userId
    );

    try {
      const { data: enrollments } = await supabaseAdmin
        .from("enrollments")
        .select("user:users!enrollments_user_id_fkey(email, email_consent)")
        .eq("classroom_id", classroomId);

      // PDPA: only email students who explicitly opted in to email notifications
      const studentEmails = (enrollments || [])
        .filter((e: any) => e.user?.email_consent === true)
        .map((e: any) => e.user?.email as string | undefined)
        .filter((email): email is string => Boolean(email));

      sendAssignmentNotification(studentEmails, {
        title: assignment.title,
        description: assignment.description,
        isExam: assignment.isExam,
        dueDate: assignment.dueDate,
        classroomId: assignment.classroomId,
      }).catch((err) =>
        console.error("Failed to send assignment notification email:", err)
      );
    } catch (emailError) {
      console.error("Error fetching students for email notification:", emailError);
    }

    revalidatePath(`/classroom/${classroomId}`);
    return { success: true, data: assignment };
  } catch (error) {
    console.error("Create assignment error:", error);
    await logSystemEvent(
      "CREATE_ASSIGNMENT",
      "ERROR",
      `เกิดข้อผิดพลาดในการสร้างแบบฝึกหัด: ${error instanceof Error ? error.message : "Unknown error"}`,
      session.userId
    );
    return { success: false, error: "ไม่สามารถสั่งแบบฝึกหัดได้เนื่องจากข้อผิดพลาดของระบบ" };
  }
}

export async function submitQuizAction(
  assignmentId: string,
  score: number,
  answers: any[],
  violationCount: number = 0,
  isAutoSubmitted: boolean = false
): Promise<ActionResponse> {
  const session = await getSession();
  if (!session || session.role !== "LEARNER") {
    return { success: false, error: "ไม่มีสิทธิ์ในการดำเนินการนี้ (เฉพาะผู้เรียนเท่านั้น)" };
  }

  let assignmentTitle = "ไม่ทราบชื่อ";
  let isExamMode = false;

  try {
    const supabaseAdmin = createSupabaseAdminClient();

    const { data: assignmentRow } = await supabaseAdmin
      .from("assignments")
      .select("*, classroom:classrooms!assignments_classroom_id_fkey(*)")
      .eq("id", assignmentId)
      .maybeSingle();

    if (!assignmentRow) {
      await logSystemEvent(
        "SUBMIT_QUIZ",
        "ERROR",
        `พยายามส่งแบบฝึกหัดที่ไม่มีอยู่ในระบบ (ID: ${assignmentId})`,
        session.userId
      );
      return { success: false, error: "ไม่พบการมอบหมายแบบฝึกหัดนี้" };
    }

    const assignment = mapAssignment(assignmentRow)!;
    assignmentTitle = assignment.title;
    isExamMode = assignment.isExam;

    if (assignment.dueDate && new Date() > assignment.dueDate && !assignment.allowLate) {
      const examText = isExamMode ? " (โหมดสอบ)" : "";
      await logSystemEvent(
        "SUBMIT_QUIZ",
        "ERROR",
        `พยายามส่งแบบฝึกหัด "${assignmentTitle}"${examText} ล่าช้าแต่ระบบปิดรับแล้ว`,
        session.userId
      );
      return { success: false, error: "เลยกำหนดส่งแล้วและผู้สอนปิดรับการส่งล่าช้า" };
    }

    const { data: enrollment } = await supabaseAdmin
      .from("enrollments")
      .select("id")
      .eq("user_id", session.userId)
      .eq("classroom_id", assignment.classroomId)
      .maybeSingle();

    if (!enrollment) {
      const examText = isExamMode ? " (โหมดสอบ)" : "";
      await logSystemEvent(
        "SUBMIT_QUIZ",
        "ERROR",
        `พยายามส่งแบบฝึกหัด "${assignmentTitle}"${examText} โดยไม่ได้อยู่ในห้องเรียนนี้`,
        session.userId
      );
      return { success: false, error: "คุณไม่ได้อยู่ในห้องเรียนนี้" };
    }

    const serverQuestions = generateSeededQuestions(
      session.userId,
      assignmentId,
      assignment.assignmentType || "RESISTOR",
      assignment.questionCount,
      assignment.questionMode || "INPUT",
      assignment.bandType,
      assignment.multimeterMode || "ALL"
    );

    let calculatedScore = 0;
    const gradedAnswers = answers.map((attempt: any, index: number) => {
      const currentQuestion = serverQuestions[index];
      if (!currentQuestion) return attempt;

      const cleanAnswer = (attempt.userAnswer || "").trim();
      let isCorrect = false;
      let formattedUserAnswer = attempt.isTimeout
        ? "หมดเวลา"
        : cleanAnswer || "ข้าม";

      if (cleanAnswer && !attempt.isTimeout) {
        if (assignment.assignmentType === "MULTIMETER" && currentQuestion.multimeterData) {
          const parsed = parseMultimeterAnswer(
            cleanAnswer,
            currentQuestion.multimeterData.range.type as "DCV" | "ACV" | "OHM" | "DCmA"
          );
          if (parsed !== null) {
            const diff = Math.abs(parsed - currentQuestion.multimeterData.value);
            isCorrect = diff <= 0.001;
          }
        } else if (assignment.assignmentType === "RESISTOR_REVERSE") {
          const bandCount = (currentQuestion.bands || 4) as 4 | 5;
          if (currentQuestion.resistance !== undefined) {
            isCorrect = isReverseBandAnswerCorrect(
              cleanAnswer,
              currentQuestion.resistance,
              currentQuestion.tolerance ?? 5,
              bandCount
            );
          }
          if (cleanAnswer !== "ข้าม" && cleanAnswer !== "หมดเวลา") {
            formattedUserAnswer = formatBandNamesTh(cleanAnswer);
          }
        } else {
          const parsed = parseTextAnswer(cleanAnswer);
          if (parsed !== null && currentQuestion.resistance !== undefined) {
            const diff = Math.abs(parsed - currentQuestion.resistance);
            const limit = 0.01 * currentQuestion.resistance;
            isCorrect = diff <= limit;
          }
        }
      }

      if (isCorrect) {
        calculatedScore++;
      }

      return {
        ...attempt,
        question: currentQuestion,
        userAnswer: formattedUserAnswer,
        isCorrect,
      };
    });

    const { data: submissionRow, error: subError } = await supabaseAdmin
      .from("submissions")
      .insert({
        assignment_id: assignmentId,
        student_id: session.userId,
        score: calculatedScore,
        answers: gradedAnswers,
        violation_count: violationCount,
        is_auto_submitted: isAutoSubmitted,
      })
      .select("*")
      .single();

    if (subError) throw subError;
    const submission = mapSubmission(submissionRow)!;

    // Award EXP atomically
    const expEarned = calculatedScore * 10;
    if (expEarned > 0) {
      await supabaseAdmin.rpc("increment_enrollment_exp", {
        p_user_id: session.userId,
        p_classroom_id: assignment.classroomId,
        p_amount: expEarned,
      });
    }

    // Check Gamification Badges (15 tiered badges)
    const newBadges = new Set<string>();
    const totalQ = assignment.questionCount || 0;
    const scoreRatio = totalQ > 0 ? calculatedScore / totalQ : 0;
    const isPerfect = totalQ > 0 && calculatedScore === totalQ;

    // Immediate single-submission badges
    newBadges.add("FIRST_STEP");
    if (scoreRatio >= 0.8) {
      newBadges.add("SHARP_EYE");
    }
    if (isPerfect) {
      newBadges.add("FIRST_PERFECT");
    }
    if (assignment.isExam && scoreRatio >= 0.8) {
      newBadges.add("EXAM_PASSER");
      if (violationCount === 0) {
        newBadges.add("CLEAN_EXAM");
      }
    }
    if (assignment.isExam && isPerfect) {
      newBadges.add("EXAM_ACE");
    }
    if (scoreRatio >= 0.9) {
      if (assignment.assignmentType === "MULTIMETER") {
        newBadges.add("MULTIMETER_ACE");
      } else if (String(assignment.bandType) === "5") {
        newBadges.add("RESISTOR_5_PRO");
      } else if (String(assignment.bandType) === "4") {
        newBadges.add("RESISTOR_4_PRO");
      }
    }

    // Cumulative progress badges across this classroom
    const { data: classAssignments } = await supabaseAdmin
      .from("assignments")
      .select("id, question_count, due_date")
      .eq("classroom_id", assignment.classroomId);

    const assignmentMetaMap = new Map<
      string,
      { questionCount: number; dueDate: string | null }
    >();
    const classAssignmentIds = (classAssignments || []).map((a: any) => {
      assignmentMetaMap.set(a.id, {
        questionCount: a.question_count ?? 0,
        dueDate: a.due_date ?? null,
      });
      return a.id;
    });

    if (classAssignmentIds.length > 0) {
      const { data: studentSubs } = await supabaseAdmin
        .from("submissions")
        .select("assignment_id, score, created_at")
        .eq("student_id", session.userId)
        .in("assignment_id", classAssignmentIds);

      const subsList = studentSubs || [];
      const subCount = subsList.length;

      if (subCount >= 3) newBadges.add("HARD_WORKER");
      if (subCount >= 5) newBadges.add("DEDICATED_5");
      if (subCount >= 10) newBadges.add("VETERAN_10");

      let perfectCount = 0;
      let onTimeCount = 0;
      for (const s of subsList) {
        const meta = assignmentMetaMap.get(s.assignment_id);
        if (!meta) continue;
        if (meta.questionCount > 0 && s.score === meta.questionCount) {
          perfectCount++;
        }
        if (
          meta.dueDate &&
          s.created_at &&
          new Date(s.created_at) <= new Date(meta.dueDate)
        ) {
          onTimeCount++;
        }
      }

      if (perfectCount >= 3) newBadges.add("PERFECT_STREAK_3");
      if (perfectCount >= 5) newBadges.add("PERFECT_MASTER_5");
      if (onTimeCount >= 3) newBadges.add("PUNCTUAL_PRO");
    }

    if (newBadges.size > 0) {
      await supabaseAdmin.from("user_badges").upsert(
        Array.from(newBadges).map((badgeId) => ({
          user_id: session.userId,
          badge_id: badgeId,
        })),
        { onConflict: "user_id,badge_id", ignoreDuplicates: true }
      );
    }

    const examText = assignment.isExam ? " (โหมดสอบ)" : "";
    const violationText =
      assignment.isExam && violationCount > 0
        ? ` [พบการละเมิดกฎ ${violationCount} ครั้ง]`
        : "";
    await logSystemEvent(
      "SUBMIT_QUIZ",
      "SUCCESS",
      `ส่งแบบฝึกหัด "${assignment.title}"${examText} สำเร็จ ได้คะแนน ${calculatedScore}/${assignment.questionCount}${violationText} ได้รับ ${expEarned} EXP`,
      session.userId
    );

    revalidatePath(`/classroom/${assignment.classroomId}`);
    return { success: true, data: submission };
  } catch (error) {
    console.error("Submit quiz error:", error);
    const examText = isExamMode ? " (โหมดสอบ)" : "";
    await logSystemEvent(
      "SUBMIT_QUIZ",
      "ERROR",
      `เกิดข้อผิดพลาดในการบันทึกคำตอบแบบฝึกหัด "${assignmentTitle}"${examText}: ${error instanceof Error ? error.message : "Unknown error"}`,
      session.userId
    );
    return { success: false, error: "ไม่สามารถบันทึกคำตอบได้เนื่องจากข้อผิดพลาดของระบบ" };
  }
}

export async function getUserClassroomsAction() {
  const session = await getSession();
  if (!session) return [];
  try {
    const supabaseAdmin = createSupabaseAdminClient();
    if (session.role === "TEACHER") {
      const { data } = await supabaseAdmin
        .from("classrooms")
        .select("id, name, code")
        .eq("teacher_id", session.userId)
        .order("created_at", { ascending: false });
      return data || [];
    } else {
      const { data } = await supabaseAdmin
        .from("enrollments")
        .select("classroom:classrooms!enrollments_classroom_id_fkey(id, name, code)")
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false });
      return (data || []).map((enr: any) => enr.classroom).filter(Boolean);
    }
  } catch {
    return [];
  }
}

export async function updateClassroomAction(
  classroomId: string,
  name: string,
  description: string | null
): Promise<ActionResponse> {
  const session = await getSession();
  if (!session || (session.role !== "TEACHER" && session.role !== "ADMIN")) {
    return { success: false, error: "ไม่มีสิทธิ์ในการดำเนินการนี้" };
  }

  if (!name || name.trim().length < 2) {
    return { success: false, error: "ชื่อห้องเรียนต้องมีตัวอักษรอย่างน้อย 2 ตัว" };
  }

  try {
    const supabaseAdmin = createSupabaseAdminClient();
    let query = supabaseAdmin
      .from("classrooms")
      .select("id")
      .eq("id", classroomId);

    if (session.role !== "ADMIN") {
      query = query.eq("teacher_id", session.userId);
    }

    const { data: existing } = await query.maybeSingle();
    if (!existing) {
      return { success: false, error: "ไม่พบห้องเรียนนี้หรือคุณไม่มีสิทธิ์ในการดำเนินการ" };
    }

    const { data: updated, error } = await supabaseAdmin
      .from("classrooms")
      .update({
        name: name.trim(),
        description: description || null,
      })
      .eq("id", classroomId)
      .select("*")
      .single();

    if (error) throw error;

    revalidateTag("all-classrooms", "max");
    revalidatePath(`/classroom`);
    revalidatePath(`/classroom/${classroomId}`);
    return { success: true, data: mapClassroom(updated) };
  } catch (error) {
    console.error("Update classroom error:", error);
    return { success: false, error: "ไม่สามารถอัปเดตข้อมูลห้องเรียนได้เนื่องจากข้อผิดพลาดของระบบ" };
  }
}

export async function deleteClassroomAction(
  classroomId: string,
  confirmText: string
): Promise<ActionResponse> {
  const session = await getSession();
  if (!session || (session.role !== "TEACHER" && session.role !== "ADMIN")) {
    return { success: false, error: "ไม่มีสิทธิ์ในการดำเนินการนี้" };
  }

  if (confirmText !== "DELETE") {
    return { success: false, error: "กรุณาพิมพ์ยืนยันให้ถูกต้อง" };
  }

  try {
    const supabaseAdmin = createSupabaseAdminClient();
    let query = supabaseAdmin
      .from("classrooms")
      .select("id")
      .eq("id", classroomId);

    if (session.role !== "ADMIN") {
      query = query.eq("teacher_id", session.userId);
    }

    const { data: existing } = await query.maybeSingle();
    if (!existing) {
      return { success: false, error: "ไม่พบห้องเรียนนี้หรือคุณไม่มีสิทธิ์ในการดำเนินการ" };
    }

    const { error } = await supabaseAdmin
      .from("classrooms")
      .delete()
      .eq("id", classroomId);

    if (error) throw error;

    revalidateTag("all-classrooms", "max");
    revalidatePath(`/classroom`);
    return { success: true };
  } catch (error) {
    console.error("Delete classroom error:", error);
    return { success: false, error: "ไม่สามารถลบห้องเรียนได้เนื่องจากข้อผิดพลาดของระบบ" };
  }
}

export async function updateAssignmentAction(
  assignmentId: string,
  formData: FormData
): Promise<ActionResponse> {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") {
    return { success: false, error: "ไม่มีสิทธิ์ในการดำเนินการนี้ (เฉพาะผู้สอนเท่านั้น)" };
  }

  const title = (formData.get("title") as string)?.trim();
  const description = formData.get("description") as string;
  const bandType = formData.get("bandType") as string;
  const assignmentType = (formData.get("assignmentType") as string) || "RESISTOR";
  const questionCountStr = formData.get("questionCount") as string;
  const dueDateStr = formData.get("dueDate") as string;
  const allowLateStr = formData.get("allowLate") as string;
  const timeLimitStr = formData.get("timeLimit") as string;
  const allowMobileStr = formData.get("allowMobile") as string;
  const showSolutionsStr = formData.get("showSolutions") as string;
  const questionMode = (formData.get("questionMode") as string) || "INPUT";
  const multimeterMode = (formData.get("multimeterMode") as string) || "ALL";

  if (!title || title.length < 2) {
    return { success: false, error: "กรุณากรอกหัวข้อแบบฝึกหัดอย่างน้อย 2 ตัวอักษร" };
  }
  if (bandType !== "4" && bandType !== "5") {
    return { success: false, error: "รูปแบบแถบสีไม่ถูกต้อง" };
  }
  const questionCount = parseInt(questionCountStr, 10);
  if (isNaN(questionCount) || questionCount < 1 || questionCount > 50) {
    return { success: false, error: "จำนวนข้อไม่ถูกต้อง (กำหนดได้ 1-50 ข้อ)" };
  }

  let dueDate: Date | null = null;
  if (dueDateStr && dueDateStr.trim() !== "") {
    const localDateStr =
      dueDateStr.includes("T") && !dueDateStr.includes("Z") && !dueDateStr.includes("+")
        ? `${dueDateStr}:00+07:00`
        : dueDateStr;
    dueDate = new Date(localDateStr);
    if (isNaN(dueDate.getTime())) {
      return { success: false, error: "วันกำหนดส่งไม่ถูกต้อง" };
    }
  }

  const allowLate = allowLateStr === "true" || allowLateStr === "on";

  try {
    const supabaseAdmin = createSupabaseAdminClient();
    const { data: existingRow } = await supabaseAdmin
      .from("assignments")
      .select("*, classroom:classrooms!assignments_classroom_id_fkey(teacher_id)")
      .eq("id", assignmentId)
      .maybeSingle();

    if (!existingRow || existingRow.classroom?.teacher_id !== session.userId) {
      return { success: false, error: "ไม่พบแบบฝึกหัด หรือไม่มีสิทธิ์ในการดำเนินการ" };
    }

    const existing = mapAssignment(existingRow)!;
    let timeLimit: number | null = existing.timeLimit;
    if (existing.isExam && timeLimitStr !== null) {
      if (timeLimitStr.trim() === "") {
        timeLimit = null;
      } else {
        const parsed = parseInt(timeLimitStr, 10);
        timeLimit = isNaN(parsed) || parsed < 1 ? null : parsed;
      }
    }

    const allowMobile = existing.isExam
      ? allowMobileStr === "true" || allowMobileStr === "on"
      : true;

    const showSolutions = existing.isExam
      ? showSolutionsStr === "true" || showSolutionsStr === "on"
      : true;

    const { data: updated, error } = await supabaseAdmin
      .from("assignments")
      .update({
        title,
        description: description || null,
        band_type: bandType,
        assignment_type: assignmentType,
        question_count: questionCount,
        due_date: dueDate ? dueDate.toISOString() : null,
        allow_late: allowLate,
        time_limit: timeLimit,
        allow_mobile: allowMobile,
        show_solutions: showSolutions,
        question_mode: questionMode,
        multimeter_mode: multimeterMode,
      })
      .eq("id", assignmentId)
      .select("*")
      .single();

    if (error) throw error;

    revalidatePath(`/classroom/${existing.classroomId}`);
    return { success: true, data: mapAssignment(updated) };
  } catch (error) {
    console.error("Update assignment error:", error);
    return { success: false, error: "ไม่สามารถอัปเดตแบบฝึกหัดได้" };
  }
}

export async function deleteAssignmentAction(
  assignmentId: string
): Promise<ActionResponse> {
  const session = await getSession();
  if (!session || session.role !== "TEACHER") {
    return { success: false, error: "ไม่มีสิทธิ์ในการดำเนินการนี้ (เฉพาะผู้สอนเท่านั้น)" };
  }

  try {
    const supabaseAdmin = createSupabaseAdminClient();
    const { data: existing } = await supabaseAdmin
      .from("assignments")
      .select("id, classroom_id, classroom:classrooms!assignments_classroom_id_fkey(teacher_id)")
      .eq("id", assignmentId)
      .maybeSingle();

    const classroomObj = Array.isArray((existing as any)?.classroom)
      ? (existing as any).classroom[0]
      : (existing as any)?.classroom;

    if (!existing || classroomObj?.teacher_id !== session.userId) {
      return { success: false, error: "ไม่พบแบบฝึกหัด หรือไม่มีสิทธิ์ในการดำเนินการ" };
    }

    const { error } = await supabaseAdmin
      .from("assignments")
      .delete()
      .eq("id", assignmentId);

    if (error) throw error;

    revalidatePath(`/classroom/${existing.classroom_id}`);
    return { success: true };
  } catch (error) {
    console.error("Delete assignment error:", error);
    return { success: false, error: "ไม่สามารถลบแบบฝึกหัดได้" };
  }
}
