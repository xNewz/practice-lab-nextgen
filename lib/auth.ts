import { createSupabaseAdminClient, createSupabaseServerClient } from "./supabase/server";
import type { UserRole } from "./mappers";

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  image?: string;
  role: UserRole;
}

/**
 * Gets the current authenticated user's session via verified JWT claims + public.users
 */
export async function getSession(): Promise<SessionPayload | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getClaims();

    const claims = !error ? data?.claims : null;
    if (!claims?.sub || claims.is_anonymous === true) return null;

    const userId = claims.sub;
    const supabaseAdmin = createSupabaseAdminClient();
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("users")
      .select("id, email, name, image, role")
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
      };
    }

    return {
      userId: profile.id,
      email: profile.email,
      name: profile.name,
      image: profile.image || undefined,
      role: profile.role as UserRole,
    };
  } catch {
    return null;
  }
}

/**
 * Gets full user data from database based on current Supabase session
 */
export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;

  try {
    const supabaseAdmin = createSupabaseAdminClient();
    const { data: user, error } = await supabaseAdmin
      .from("users")
      .select("id, email, name, image, role, created_at")
      .eq("id", session.userId)
      .maybeSingle();

    if (error || !user) return null;

    return {
      id: user.id as string,
      email: user.email as string,
      name: user.name as string,
      image: (user.image ?? null) as string | null,
      role: user.role as UserRole,
      createdAt: new Date(user.created_at),
    };
  } catch {
    return null;
  }
}

/**
 * Signs out the current Supabase session
 */
export async function logout() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
}
