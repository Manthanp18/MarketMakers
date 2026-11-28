import { NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { createServerClient } from '@supabase/ssr';

export async function middleware(request: NextRequest) {
  const hostname = request.headers.get("host") || "";
  const { pathname } = request.nextUrl;

  // Update session for auth
  const { supabaseResponse, user } = await updateSession(request);

  // Handle subdomain routing
  let targetPath = pathname;
  let isLocalDev = hostname.includes("localhost") || hostname.includes("127.0.0.1");

  // Production subdomain routing
  if (!isLocalDev) {
    if (hostname.startsWith("dashboard.")) {
      if (pathname === "/") {
        targetPath = "/dashboard";
      } else if (!pathname.startsWith("/dashboard")) {
        targetPath = `/dashboard${pathname}`;
      }
    } else if (hostname.startsWith("admin.")) {
      if (pathname === "/") {
        targetPath = "/admin";
      } else if (!pathname.startsWith("/admin")) {
        targetPath = `/admin${pathname}`;
      }
    }
    // Block direct access to /dashboard and /admin on main domain
    else if (pathname.startsWith("/dashboard") || pathname.startsWith("/admin")) {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  // Protected routes
  const protectedPaths = ['/dashboard', '/admin'];
  const isProtectedPath = protectedPaths.some(path => targetPath.startsWith(path));

  if (isProtectedPath && !user) {
    // Redirect to login if not authenticated
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  // Admin-only protection
  if (targetPath.startsWith('/admin') && user) {
    // Check if user is admin using metadata (avoids RLS issues)
    const userRole = user.user_metadata?.role;

    if (userRole !== 'admin') {
      // Redirect non-admin users to dashboard
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  // If we need to rewrite the path
  if (targetPath !== pathname) {
    return NextResponse.rewrite(new URL(targetPath, request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};
