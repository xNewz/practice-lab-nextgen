"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { BADGES } from "@/lib/gamification";

export async function equipBadgeAction(badgeId: string | null) {
  const session = await getSession();
  if (!session) {
    return { success: false, error: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" };
  }

  const supabaseAdmin = createSupabaseAdminClient();

  if (badgeId !== null) {
    if (!BADGES[badgeId]) {
      return { success: false, error: "ไม่พบข้อมูลเหรียญรางวัลนี้" };
    }

    const { data: owned, error: checkError } = await supabaseAdmin
      .from("user_badges")
      .select("badge_id")
      .eq("user_id", session.userId)
      .eq("badge_id", badgeId)
      .maybeSingle();

    if (checkError || !owned) {
      return {
        success: false,
        error: "คุณยังไม่ได้ปลดล็อกเหรียญรางวัลนี้",
      };
    }
  }

  const { error: updateError } = await supabaseAdmin
    .from("users")
    .update({ equipped_badge_id: badgeId })
    .eq("id", session.userId);

  if (updateError) {
    console.error("[equipBadgeAction] Update failed:", updateError);
    return {
      success: false,
      error: "ไม่สามารถบันทึกเหรียญที่ปักหมุดได้ กรุณาลองใหม่อีกครั้ง",
    };
  }

  revalidatePath("/", "layout");
  revalidatePath("/classroom");
  revalidatePath("/donate");

  return { success: true, equippedBadgeId: badgeId };
}
