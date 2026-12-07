import type { NextRequest } from "next/server";
import {
  updateSession,
  redirectWithSupabaseCookies,
} from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  const { supabaseResponse, claims, supabase } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  const isAuthenticated = Boolean(claims?.sub) && claims?.is_anonymous !== true;
  const isProtectedRoute = pathname.startsWith("/classroom");
  const isAdminRoute = pathname.startsWith("/admin");
  const isAuthRoute = pathname === "/login" || pathname === "/register";

  if (!isAuthenticated) {
    if (isProtectedRoute || isAdminRoute) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return redirectWithSupabaseCookies(loginUrl, supabaseResponse);
    }
    return supabaseResponse;
  }

  if ((isAdminRoute || isAuthRoute) && supabase && claims?.sub) {
    let role = "LEARNER";
    try {
      const { data } = await supabase
        .from("users")
        .select("role")
        .eq("id", claims.sub)
        .maybeSingle();
      if (data?.role) role = data.role;
    } catch {
      // Fallback to LEARNER if profile lookup fails
    }

    if (isAdminRoute && role !== "ADMIN") {
      return redirectWithSupabaseCookies(
        new URL("/classroom", request.url),
        supabaseResponse
      );
    }

    if (isAuthRoute) {
      const destination = role === "ADMIN" ? "/admin" : "/classroom";
      return redirectWithSupabaseCookies(
        new URL(destination, request.url),
        supabaseResponse
      );
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|manifest\\.webmanifest|opengraph-image|twitter-image|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
