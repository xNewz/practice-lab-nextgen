import { unstable_cache } from "next/cache";
import { createSupabaseAdminClient } from "./supabase/server";
import { mapSystemSetting, type UserRole } from "./mappers";

export const getCachedSystemSettings = unstable_cache(
  async () => {
    try {
      const supabaseAdmin = createSupabaseAdminClient();
      const { data } = await supabaseAdmin
        .from("system_settings")
        .select("*")
        .eq("id", "global")
        .maybeSingle();
      return mapSystemSetting(data);
    } catch {
      return null;
    }
  },
  ["system-settings"],
  {
    revalidate: 60,
    tags: ["system-settings"],
  }
);

export async function getCachedUserClassrooms(userId: string, role: UserRole) {
  if (role !== "TEACHER" && role !== "LEARNER") return [];

  const cachedFn = unstable_cache(
    async () => {
      try {
        const supabaseAdmin = createSupabaseAdminClient();
        if (role === "TEACHER") {
          const { data } = await supabaseAdmin
            .from("classrooms")
            .select("id, name, code")
            .eq("teacher_id", userId)
            .order("created_at", { ascending: false });
          return (data || []) as Array<{ id: string; name: string; code: string }>;
        }

        const { data } = await supabaseAdmin
          .from("enrollments")
          .select("classroom:classrooms!enrollments_classroom_id_fkey(id, name, code)")
          .eq("user_id", userId)
          .order("created_at", { ascending: false });

        return ((data || [])
          .map((e: any) => e.classroom)
          .filter(Boolean)) as Array<{ id: string; name: string; code: string }>;
      } catch {
        return [];
      }
    },
    ["user-classrooms", userId, role],
    {
      revalidate: 60,
      tags: [`user-classrooms-${userId}`, "all-classrooms"],
    }
  );

  return cachedFn();
}
