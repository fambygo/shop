import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { url, key } from "./lib/supabase/creds"

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      }
    }
  })

  const { data } = await supabase.auth.getClaims()

  const { pathname } = request.nextUrl
  const loggedIn = !!data?.claims
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/")
  const needsLogin = pathname === "/auth/update-password" || pathname.startsWith("/account") || isAdminRoute
  const guestOnly = pathname.startsWith("/auth/") && !needsLogin && pathname !== "/auth/verify"
  let target = loggedIn && guestOnly ? "/" : !loggedIn && needsLogin ? "/auth/sign-in" : null

  // Admin routes: verify the session with the auth server (catches revoked sessions), then check the admins table
  if (!target && isAdminRoute) {
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) {
      target = "/auth/sign-in"
    } else {
      const { data: isAdmin } = await supabase.rpc("is_admin")
      if (isAdmin !== true) target = "/"
    }
  }

  if (target) {
    const redirect = NextResponse.redirect(new URL(target, request.url))
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c))
    return redirect
  }
  return response
}

export const config = { matcher: ["/auth/:path*", "/account/:path*", "/admin/:path*"] }
