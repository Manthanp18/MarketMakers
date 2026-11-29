import { NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { createServerClient } from '@supabase/ssr';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Update session for auth
  const { supabaseResponse, user } = await updateSession(request);

  console.log('Middleware check:', {
    pathname,
    hasUser: !!user,
    userRole: user?.user_metadata?.role,
    userEmail: user?.email
  });

  // Protected routes
  const protectedPaths = ['/dashboard', '/admin'];
  const isProtectedPath = protectedPaths.some(path => pathname.startsWith(path));

  if (isProtectedPath && !user) {
    console.log('Middleware: Protected path without user, redirecting to login');
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  // Admin-only protection
  if (pathname.startsWith('/admin') && user) {
    // Check if user is admin using metadata (avoids RLS issues)
    const userRole = user.user_metadata?.role;

    if (userRole !== 'admin') {
      console.log('Middleware: User is not admin, redirecting to dashboard');
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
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
