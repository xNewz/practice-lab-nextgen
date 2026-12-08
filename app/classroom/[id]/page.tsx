import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import {
  mapAssignment,
  mapClassroom,
  mapEnrollment,
  mapSubmission,
} from "@/lib/mappers";
import ClassroomDetail from "./ClassroomDetail";

export const dynamic = "force-dynamic";

interface ClassroomPageProps {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    tab?: string;
  }>;
}

export default async function ClassroomDetailPage({
  params,
  searchParams,
}: ClassroomPageProps) {
  const [{ id }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabaseAdmin = createSupabaseAdminClient();

  const [classroomRes, enrollmentCheckRes] = await Promise.all([
    supabaseAdmin
      .from("classrooms")
      .select("*, teacher:users!classrooms_teacher_id_fkey(name, image, equipped_badge_id)")
      .eq("id", id)
      .maybeSingle(),
    user.role === "LEARNER"
      ? supabaseAdmin
          .from("enrollments")
          .select("id")
          .eq("user_id", user.id)
          .eq("classroom_id", id)
          .maybeSingle()
      : Promise.resolve({ data: { id: "authorized" } }),
  ]);

  const classroomRow = classroomRes.data;
  if (!classroomRow) {
    redirect("/classroom");
  }

  const classroom = mapClassroom(classroomRow)!;

  if (user.role === "TEACHER" && classroom.teacherId !== user.id) {
    redirect("/classroom");
  }
  if (user.role === "LEARNER" && !enrollmentCheckRes.data) {
    redirect("/classroom");
  }

  const [enrollmentsRes, assignmentsRes] = await Promise.all([
    supabaseAdmin
      .from("enrollments")
      .select(
        "*, user:users!enrollments_user_id_fkey(id, name, email, image, equipped_badge_id, badges:user_badges(badge_id))"
      )
      .eq("classroom_id", id),
    supabaseAdmin
      .from("assignments")
      .select("*")
      .eq("classroom_id", id)
      .order("created_at", { ascending: false }),
  ]);

  const canViewAllStudentDetails =
    user.role === "TEACHER" || user.role === "ADMIN";

  const enrollments = (enrollmentsRes.data || [])
    .map((e: any) => ({
      ...mapEnrollment(e)!,
      user: {
        id: e.user?.id as string,
        name: (e.user?.name ?? "") as string,
        // PDPA Data Minimization: do not expose classmates' email addresses to other learners
        email:
          canViewAllStudentDetails || e.user?.id === user.id
            ? ((e.user?.email ?? "") as string)
            : "",
        image: (e.user?.image ?? null) as string | null,
        equippedBadgeId: (e.user?.equipped_badge_id ?? null) as string | null,
        badges: (e.user?.badges || []).map((b: any) => ({
          badgeId: b.badge_id as string,
        })),
      },
    }))
    .sort((a, b) => a.user.name.localeCompare(b.user.name));

  const assignments = (assignmentsRes.data || []).map((a: any) => mapAssignment(a)!);
  const assignmentIds = assignments.map((a) => a.id);

  let submissions: any[] = [];
  if (assignmentIds.length > 0) {
    let subQuery = supabaseAdmin
      .from("submissions")
      .select("*")
      .in("assignment_id", assignmentIds)
      .order("created_at", { ascending: false });

    // PDPA Data Minimization: learners only receive their own submissions, not peers' answers/scores
    if (!canViewAllStudentDetails) {
      subQuery = subQuery.eq("student_id", user.id);
    }

    const { data: submissionsRes } = await subQuery;
    submissions = (submissionsRes || []).map((s: any) => mapSubmission(s)!);
  }

  return (
    <ClassroomDetail
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        equippedBadgeId: user.equippedBadgeId,
        role: user.role,
      }}
      classroom={{
        id: classroom.id,
        code: classroom.code,
        name: classroom.name,
        description: classroom.description,
        teacher: {
          name: classroomRow.teacher?.name || "ไม่ทราบชื่อ",
          image: classroomRow.teacher?.image ?? null,
          equippedBadgeId: classroomRow.teacher?.equipped_badge_id ?? null,
        },
      }}
      assignments={assignments}
      enrollments={enrollments}
      submissions={submissions}
      initialTab={resolvedSearchParams?.tab}
    />
  );
}
