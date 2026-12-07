"use server";

import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { clearAttempts } from "@/lib/rateLimit";
import { mapBannedIP } from "@/lib/mappers";

async function checkAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    throw new Error("Unauthorized: เฉพาะผู้ดูแลระบบ (ADMIN) เท่านั้น");
  }
  return user;
}

export async function getBannedIPsAction() {
  try {
    await checkAdmin();
    const supabaseAdmin = createSupabaseAdminClient();

    const { data, error } = await supabaseAdmin
      .from("banned_ips")
      .select("ip, reason, created_at, expires_at, banned_by_id, banned_by:users!banned_ips_banned_by_id_fkey(name)")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const bannedIPs = (data || []).map((row: any) => ({
      ...mapBannedIP(row)!,
      bannedBy: row.banned_by ? { name: row.banned_by.name as string } : null,
    }));

    // Cleanup expired bans while we're here
    const now = new Date();
    const expiredBans = bannedIPs.filter((b) => b.expiresAt && b.expiresAt < now);
    if (expiredBans.length > 0) {
      await supabaseAdmin
        .from("banned_ips")
        .delete()
        .in(
          "ip",
          expiredBans.map((b) => b.ip)
        );
      return {
        success: true,
        bannedIPs: bannedIPs.filter((b) => !b.expiresAt || b.expiresAt >= now),
      };
    }

    return { success: true, bannedIPs };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to fetch banned IPs" };
  }
}

export async function banIPAction(formData: FormData) {
  try {
    const admin = await checkAdmin();
    const ip = (formData.get("ip") as string)?.trim();
    const reason = (formData.get("reason") as string)?.trim();
    const durationHours = parseInt(formData.get("duration") as string, 10);

    if (!ip || !reason) {
      return { success: false, error: "กรุณากรอก IP และเหตุผล" };
    }

    let expiresAt: Date | null = null;
    if (durationHours > 0) {
      expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + durationHours);
    }

    const supabaseAdmin = createSupabaseAdminClient();
    const { error } = await supabaseAdmin.from("banned_ips").upsert(
      {
        ip,
        reason,
        expires_at: expiresAt ? expiresAt.toISOString() : null,
        banned_by_id: admin.id,
        created_at: new Date().toISOString(),
      },
      { onConflict: "ip" }
    );

    if (error) throw error;

    await supabaseAdmin.from("system_logs").insert({
      action: "MANUAL_BAN",
      status: "SUCCESS",
      details: `แบน IP: ${ip} (เหตุผล: ${reason}, ระยะเวลา: ${durationHours > 0 ? durationHours + " ชม." : "ถาวร"})`,
      user_id: admin.id,
    });

    revalidatePath("/admin/security");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to ban IP" };
  }
}

export async function unbanIPAction(ip: string) {
  try {
    const admin = await checkAdmin();
    const supabaseAdmin = createSupabaseAdminClient();

    const { error } = await supabaseAdmin.from("banned_ips").delete().eq("ip", ip);
    if (error) throw error;

    clearAttempts(ip);

    await supabaseAdmin.from("system_logs").insert({
      action: "UNBAN_IP",
      status: "SUCCESS",
      details: `ปลดแบน IP: ${ip}`,
      user_id: admin.id,
    });

    revalidatePath("/admin/security");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to unban IP" };
  }
}

export async function checkIPBanStatus(ip: string): Promise<boolean> {
  try {
    const supabaseAdmin = createSupabaseAdminClient();
    const { data: ban } = await supabaseAdmin
      .from("banned_ips")
      .select("ip, expires_at")
      .eq("ip", ip)
      .maybeSingle();

    if (!ban) return false;

    if (ban.expires_at && new Date(ban.expires_at) < new Date()) {
      await supabaseAdmin.from("banned_ips").delete().eq("ip", ip);
      clearAttempts(ip);
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export async function autoBanIP(ip: string) {
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + 15);

  const supabaseAdmin = createSupabaseAdminClient();
  await supabaseAdmin.from("banned_ips").upsert(
    {
      ip,
      reason: "SYSTEM_BRUTE_FORCE",
      expires_at: expiresAt.toISOString(),
      banned_by_id: null,
      created_at: new Date().toISOString(),
    },
    { onConflict: "ip" }
  );
}
