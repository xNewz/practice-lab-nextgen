import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { mapClassroom } from "@/lib/mappers";
import ClassroomDashboard from "./ClassroomDashboard";

export const dynamic = "force-dynamic";

export default async function ClassroomPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const supabaseAdmin = createSupabaseAdminClient();
  let classrooms: any[] = [];

  if (user.role === "ADMIN") {
    const { data } = await supabaseAdmin
      .from("classrooms")
      .select(
        "*, teacher:users!classrooms_teacher_id_fkey(name), enrollments(count), assignments(count)"
      )
      .order("created_at", { ascending: false });

    classrooms = (data || []).map((c: any) => ({
      ...mapClassroom(c)!,
      teacher: { name: c.teacher?.name || "ไม่ทราบชื่อ" },
      _count: {
        enrollments: c.enrollments?.[0]?.count ?? 0,
        assignments: c.assignments?.[0]?.count ?? 0,
      },
    }));
  } else if (user.role === "TEACHER") {
    const { data } = await supabaseAdmin
      .from("classrooms")
      .select("*, enrollments(count), assignments(count)")
      .eq("teacher_id", user.id)
      .order("created_at", { ascending: false });

    classrooms = (data || []).map((c: any) => ({
      ...mapClassroom(c)!,
      _count: {
        enrollments: c.enrollments?.[0]?.count ?? 0,
        assignments: c.assignments?.[0]?.count ?? 0,
      },
    }));
  } else {
    const { data } = await supabaseAdmin
      .from("enrollments")
      .select(
        "classroom:classrooms!enrollments_classroom_id_fkey(*, teacher:users!classrooms_teacher_id_fkey(name), assignments(count))"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    classrooms = (data || [])
      .map((enr: any) => enr.classroom)
      .filter(Boolean)
      .map((c: any) => ({
        ...mapClassroom(c)!,
        teacher: { name: c.teacher?.name || "ไม่ทราบชื่อ" },
        _count: {
          assignments: c.assignments?.[0]?.count ?? 0,
        },
      }));
  }

  return (
    <ClassroomDashboard
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      }}
      classrooms={classrooms}
    />
  );
}
