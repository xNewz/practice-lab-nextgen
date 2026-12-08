import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import DonateClient from "@/components/DonateClient";

export const metadata: Metadata = {
  title: "สนับสนุนผู้พัฒนา (Donate)",
  description:
    "ร่วมสนับสนุนค่าเซิร์ฟเวอร์และพัฒนา Practice-Lab ผ่าน PromptPay QR Code พร้อมระบบตรวจสลิปอัตโนมัติเพื่อรับเหรียญผู้สนับสนุนทันที",
};

export const dynamic = "force-dynamic";

export default async function DonatePage() {
  const session = await getSession();

  let ownedBadgeIds: string[] = [];
  if (session) {
    const supabaseAdmin = createSupabaseAdminClient();
    const { data } = await supabaseAdmin
      .from("user_badges")
      .select("badge_id")
      .eq("user_id", session.userId)
      .in("badge_id", ["SUPPORTER", "PATRON_LEGEND"]);
    ownedBadgeIds = (data || []).map((row: { badge_id: string }) => row.badge_id);
  }

  return (
    <DonateClient
      isLoggedIn={Boolean(session)}
      userName={session?.name}
      ownedBadgeIds={ownedBadgeIds}
      initialEquippedBadgeId={session?.equippedBadgeId ?? null}
      promptPayId={(process.env.DONATE_PROMPTPAY_ID || "").trim()}
      accountName={(process.env.DONATE_ACCOUNT_NAME || "ผู้พัฒนา Practice-Lab").trim()}
      bankName={(process.env.DONATE_BANK_NAME || "PromptPay (พร้อมเพย์)").trim()}
      staticQrImageUrl={(process.env.DONATE_QR_IMAGE_URL || "").trim()}
      slipOkConfigured={Boolean(
        (process.env.SLIPOK_BRANCH_ID || "").trim() &&
          (process.env.SLIPOK_API_KEY || "").trim()
      )}
    />
  );
}
