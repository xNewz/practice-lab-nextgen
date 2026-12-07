import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getSession } from "@/lib/auth";
import { logSystemEvent } from "@/lib/logger";
import { mapExamViolation } from "@/lib/mappers";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "LEARNER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { assignmentId, type, details } = await req.json();

    if (!assignmentId || !type) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const supabaseAdmin = createSupabaseAdminClient();
    const { data: assignment } = await supabaseAdmin
      .from("assignments")
      .select("id, title, is_exam")
      .eq("id", assignmentId)
      .maybeSingle();

    if (!assignment || !assignment.is_exam) {
      return NextResponse.json(
        { error: "Invalid assignment or not an exam" },
        { status: 400 }
      );
    }

    const { data: violationRow, error } = await supabaseAdmin
      .from("exam_violations")
      .insert({
        assignment_id: assignmentId,
        student_id: session.userId,
        type,
        details: details || null,
      })
      .select("*")
      .single();

    if (error) throw error;

    await logSystemEvent(
      "EXAM_VIOLATION",
      "ERROR",
      `พบการละเมิดกฎการสอบใน "${assignment.title}" (${type}): ${details || "ไม่มีรายละเอียด"}`,
      session.userId
    );

    return NextResponse.json({
      success: true,
      violation: mapExamViolation(violationRow),
    });
  } catch (error) {
    console.error("Failed to log exam violation:", error);
    let userId: string | undefined = undefined;
    try {
      const session = await getSession();
      if (session) userId = session.userId;
    } catch {}

    await logSystemEvent(
      "EXAM_VIOLATION",
      "ERROR",
      `เกิดข้อผิดพลาดในการบันทึกการละเมิดกฎการสอบ: ${error instanceof Error ? error.message : "Unknown error"}`,
      userId
    );
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "LEARNER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const assignmentId = searchParams.get("assignmentId");

    if (!assignmentId) {
      return NextResponse.json({ error: "Missing assignmentId" }, { status: 400 });
    }

    const supabaseAdmin = createSupabaseAdminClient();
    const { data: warnings, error } = await supabaseAdmin
      .from("exam_violations")
      .select("*")
      .eq("assignment_id", assignmentId)
      .eq("student_id", session.userId)
      .eq("type", "TEACHER_WARNING")
      .order("created_at", { ascending: true });

    if (error) throw error;

    return NextResponse.json({
      success: true,
      warnings: (warnings || []).map(mapExamViolation),
    });
  } catch (error) {
    console.error("Failed to fetch exam warnings:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
