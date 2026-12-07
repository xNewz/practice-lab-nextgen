"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath, updateTag } from "next/cache";
import { mapSystemLog, mapSystemSetting, type UserRole } from "@/lib/mappers";

async function checkAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    throw new Error("Unauthorized: เฉพาะผู้ดูแลระบบ (ADMIN) เท่านั้น");
  }
  return user;
}

export async function getUsersAction() {
  try {
    await checkAdmin();
    const supabaseAdmin = createSupabaseAdminClient();

    const { data, error } = await supabaseAdmin
      .from("users")
      .select(
        "id, email, name, image, role, created_at, last_active, classrooms(count), enrollments(count)"
      )
      .order("created_at", { ascending: false });

    if (error) throw error;

    const users = (data || []).map((u: any) => ({
      id: u.id as string,
      email: u.email as string,
      name: u.name as string,
      image: (u.image ?? undefined) as string | undefined,
      role: u.role as UserRole,
      createdAt: new Date(u.created_at),
      lastActive: new Date(u.last_active),
      _count: {
        classroomsCreated: u.classrooms?.[0]?.count ?? 0,
        enrollments: u.enrollments?.[0]?.count ?? 0,
      },
    }));

    return { success: true, users };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to fetch users" };
  }
}

export async function adminUpdateUserRoleAction(id: string, role: UserRole) {
  try {
    const adminUser = await checkAdmin();

    if (adminUser.id === id && role !== "ADMIN") {
      return { success: false, error: "ไม่สามารถเปลี่ยนสิทธิ์ของตนเองได้" };
    }

    const supabaseAdmin = createSupabaseAdminClient();
    const { error } = await supabaseAdmin
      .from("users")
      .update({ role })
      .eq("id", id);

    if (error) throw error;

    revalidatePath("/admin/users");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update user role" };
  }
}

export async function adminDeleteUserAction(id: string) {
  try {
    const adminUser = await checkAdmin();

    if (adminUser.id === id) {
      return { success: false, error: "ไม่สามารถลบบัญชีตนเองได้" };
    }

    const supabaseAdmin = createSupabaseAdminClient();
    const { error } = await supabaseAdmin.auth.admin.deleteUser(id);

    if (error) throw error;

    revalidatePath("/admin/users");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to delete user" };
  }
}

export async function adminCreateUserAction(formData: FormData) {
  try {
    await checkAdmin();

    const email = (formData.get("email") as string)?.trim().toLowerCase();
    const name = (formData.get("name") as string)?.trim();
    const password = formData.get("password") as string;
    const role = (formData.get("role") as UserRole) || "LEARNER";

    if (!email || !name || !password || password.length < 6) {
      return { success: false, error: "ข้อมูลไม่ครบถ้วน หรือรหัสผ่านสั้นเกินไป" };
    }

    const supabaseAdmin = createSupabaseAdminClient();
    const { data: existingUser } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existingUser) {
      return { success: false, error: "อีเมลนี้ถูกใช้งานแล้ว" };
    }

    const { data: createdAuth, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name },
      });

    if (authError || !createdAuth.user) {
      return {
        success: false,
        error: authError?.message || "ไม่สามารถสร้างบัญชีผู้ใช้ได้",
      };
    }

    const { error: profileError } = await supabaseAdmin.from("users").upsert(
      {
        id: createdAuth.user.id,
        email,
        name,
        role,
        email_verified: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    if (profileError) throw profileError;

    revalidatePath("/admin/users");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to create user" };
  }
}

export async function getAdminDashboardStatsAction() {
  try {
    await checkAdmin();
    const supabaseAdmin = createSupabaseAdminClient();
    const nowIso = new Date().toISOString();
    const last24hIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const [
      totalUsersRes,
      adminUsersRes,
      teacherUsersRes,
      learnerUsersRes,
      totalClassroomsRes,
      totalEnrollmentsRes,
      totalAssignmentsRes,
      totalSubmissionsRes,
      recentUsersRes,
      recentClassroomsRes,
      activeUsersTodayRes,
      bannedIPsRes,
      recentViolationsRes,
      recentErrorsRes,
      systemSettingsRes,
    ] = await Promise.all([
      supabaseAdmin.from("users").select("id", { count: "exact", head: true }),
      supabaseAdmin
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("role", "ADMIN"),
      supabaseAdmin
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("role", "TEACHER"),
      supabaseAdmin
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("role", "LEARNER"),
      supabaseAdmin.from("classrooms").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("enrollments").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("assignments").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("submissions").select("id", { count: "exact", head: true }),
      supabaseAdmin
        .from("users")
        .select("id, name, image, email, role, created_at")
        .order("created_at", { ascending: false })
        .limit(5),
      supabaseAdmin
        .from("classrooms")
        .select("id, name, created_at, teacher:users!classrooms_teacher_id_fkey(name)")
        .order("created_at", { ascending: false })
        .limit(5),
      supabaseAdmin
        .from("users")
        .select("id", { count: "exact", head: true })
        .gte("last_active", last24hIso),
      supabaseAdmin
        .from("banned_ips")
        .select("ip", { count: "exact", head: true })
        .or(`expires_at.is.null,expires_at.gt.${nowIso}`),
      supabaseAdmin
        .from("exam_violations")
        .select(
          "id, type, details, created_at, student:users!exam_violations_student_id_fkey(name, image, email), assignment:assignments!exam_violations_assignment_id_fkey(title)"
        )
        .order("created_at", { ascending: false })
        .limit(5),
      supabaseAdmin
        .from("system_logs")
        .select("id, action, details, created_at")
        .eq("status", "ERROR")
        .order("created_at", { ascending: false })
        .limit(5),
      supabaseAdmin
        .from("system_settings")
        .select("*")
        .eq("id", "global")
        .maybeSingle(),
    ]);

    return {
      success: true,
      stats: {
        users: {
          total: totalUsersRes.count ?? 0,
          admin: adminUsersRes.count ?? 0,
          teacher: teacherUsersRes.count ?? 0,
          learner: learnerUsersRes.count ?? 0,
        },
        classrooms: totalClassroomsRes.count ?? 0,
        enrollments: totalEnrollmentsRes.count ?? 0,
        assignments: totalAssignmentsRes.count ?? 0,
        submissions: totalSubmissionsRes.count ?? 0,
        recentUsers: (recentUsersRes.data || []).map((u: any) => ({
          id: u.id,
          name: u.name,
          image: u.image,
          email: u.email,
          role: u.role,
          createdAt: new Date(u.created_at),
        })),
        recentClassrooms: (recentClassroomsRes.data || []).map((c: any) => ({
          id: c.id,
          name: c.name,
          createdAt: new Date(c.created_at),
          teacher: { name: c.teacher?.name || "ไม่ทราบชื่อ" },
        })),
        activeUsersToday: activeUsersTodayRes.count ?? 0,
        bannedIPs: bannedIPsRes.count ?? 0,
        recentViolations: (recentViolationsRes.data || []).map((v: any) => ({
          id: v.id,
          type: v.type,
          details: v.details,
          createdAt: new Date(v.created_at),
          student: v.student || { name: "Unknown", image: null, email: "" },
          assignment: v.assignment || { title: "Unknown" },
        })),
        recentErrors: (recentErrorsRes.data || []).map((e: any) => ({
          id: e.id,
          action: e.action,
          details: e.details,
          createdAt: new Date(e.created_at),
        })),
        systemSettings: systemSettingsRes.data
          ? mapSystemSetting(systemSettingsRes.data)
          : null,
      },
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to fetch dashboard stats",
    };
  }
}

export async function getSystemLogsAction() {
  try {
    await checkAdmin();
    const supabaseAdmin = createSupabaseAdminClient();

    const { data, error } = await supabaseAdmin
      .from("system_logs")
      .select("id, action, status, details, user_id, created_at, user:users!system_logs_user_id_fkey(name, email, role)")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    const logs = (data || []).map((row: any) => ({
      ...mapSystemLog(row)!,
      user: row.user || null,
    }));

    return { success: true, logs };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to fetch system logs" };
  }
}

export async function getSystemSettingsAction() {
  try {
    await checkAdmin();
    const supabaseAdmin = createSupabaseAdminClient();

    const { data: existing } = await supabaseAdmin
      .from("system_settings")
      .select("*")
      .eq("id", "global")
      .maybeSingle();

    if (existing) {
      return { success: true, settings: mapSystemSetting(existing) };
    }

    const { data: created, error } = await supabaseAdmin
      .from("system_settings")
      .insert({ id: "global" })
      .select("*")
      .single();

    if (error) throw error;

    return { success: true, settings: mapSystemSetting(created) };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to fetch settings" };
  }
}

export async function updateSystemSettingsAction(formData: FormData) {
  try {
    const adminUser = await checkAdmin();

    const maintenanceModeStr = formData.get("maintenanceMode") as string;
    const announcementEnabledStr = formData.get("announcementEnabled") as string;
    const announcementText = formData.get("announcementText") as string;
    const announcementType = (formData.get("announcementType") as string) || "INFO";

    const maintenanceMode =
      maintenanceModeStr === "true" || maintenanceModeStr === "on";
    const announcementEnabled =
      announcementEnabledStr === "true" || announcementEnabledStr === "on";

    const supabaseAdmin = createSupabaseAdminClient();
    const { data, error } = await supabaseAdmin
      .from("system_settings")
      .upsert(
        {
          id: "global",
          maintenance_mode: maintenanceMode,
          announcement_enabled: announcementEnabled,
          announcement_text: announcementText || null,
          announcement_type: announcementType,
        },
        { onConflict: "id" }
      )
      .select("*")
      .single();

    if (error) throw error;

    await supabaseAdmin.from("system_logs").insert({
      action: "UPDATE_SETTINGS",
      status: "SUCCESS",
      details: `อัปเดตการตั้งค่าระบบ: Maintenance Mode=${maintenanceMode}, Announcement=${announcementEnabled}`,
      user_id: adminUser.id,
    });

    updateTag("system-settings");
    revalidatePath("/", "layout");
    return { success: true, settings: mapSystemSetting(data) };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update settings" };
  }
}
