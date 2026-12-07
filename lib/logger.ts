import { createSupabaseAdminClient } from "./supabase/server";

export async function logSystemEvent(
  action: string,
  status: "SUCCESS" | "ERROR" | "WARNING",
  details: string,
  userId?: string
) {
  try {
    const supabaseAdmin = createSupabaseAdminClient();
    const { error } = await supabaseAdmin.from("system_logs").insert({
      action,
      status,
      details,
      user_id: userId || null,
    });
    if (error) {
      console.error("Failed to write to system_logs:", error.message);
    }
  } catch (error) {
    console.error("Failed to write to system_logs:", error);
  }
}
