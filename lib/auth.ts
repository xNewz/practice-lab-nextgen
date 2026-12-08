import { cache } from "react";
import { createSupabaseAdminClient, createSupabaseServerClient } from "./supabase/server";
import type { UserRole } from "./mappers";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  image?: string;
  equippedBadgeId?: string | null;
  role: UserRole;
  createdAt?: Date;
}

/**
 * Gets the current authenticated user's session via verified JWT claims + public.users.
 * Memoized per-request with React.cache() so RootLayout and pages share one lookup.
 */
export const getSession = cache(async (): Promise<SessionPayload | null> => {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getClaims();

    const claims = !error ? data?.claims : null;
    if (!claims?.sub || claims.is_anonymous === true) return null;

    const userId = claims.sub;
    const supabaseAdmin = createSupabaseAdminClient();
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("users")
      .select("id, email, name, image, role, created_at, equipped_badge_id")
      .eq("id", userId)
      .maybeSingle();

    if (profileError || !profile) {
      const userMeta = (claims.user_metadata || {}) as Record<string, unknown>;
      return {
        userId,
        email: (claims.email as string) || "",
        name:
          (userMeta.name as string) ||
          (userMeta.full_name as string) ||
          (claims.email as string)?.split("@")[0] ||
          "User",
        image:
          (userMeta.avatar_url as string) ||
          (userMeta.picture as string) ||
          undefined,
        role: "LEARNER",
        createdAt: new Date(),
      };
    }

    return {
      userId: profile.id,
      email: profile.email,
      name: profile.name,
      image: profile.image || undefined,
      equippedBadgeId: profile.equipped_badge_id ?? null,
      role: profile.role as UserRole,
      createdAt: new Date(profile.created_at),
    };
  } catch {
    return null;
  }
});

/**
 * Gets full user data from the already-cached per-request session (zero extra DB queries).
 */
export const getCurrentUser = cache(async () => {
  const session = await getSession();
  if (!session) return null;

  return {
    id: session.userId,
    email: session.email,
    name: session.name,
    image: session.image ?? null,
    equippedBadgeId: session.equippedBadgeId ?? null,
    role: session.role,
    createdAt: session.createdAt ?? new Date(),
  };
});

/**
 * Signs out the current Supabase session
 */
export async function logout() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
}
