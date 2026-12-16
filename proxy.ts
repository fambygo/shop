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
  const needsLogin = pathname === "/auth/update-password" || pathname.startsWith("/account")
  const guestOnly = pathname.startsWith("/auth/") && !needsLogin && pathname !== "/auth/verify"
  const target = loggedIn && guestOnly ? "/" : !loggedIn && needsLogin ? "/auth/sign-in" : null

  if (target) {
    const redirect = NextResponse.redirect(new URL(target, request.url))
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c))
    return redirect
  }

  // Admin routes: guests and non-admins get a 404. Verify the session with the auth server (catches
  // revoked sessions), then check the admins table.
  if (isAdminRoute) {
    const { data: userData } = await supabase.auth.getUser()
    const isAdmin = userData.user ? (await supabase.rpc("is_admin")).data === true : false
    if (!isAdmin) {
      const notFound = NextResponse.rewrite(new URL("/__not-found", request.url))
      response.cookies.getAll().forEach((c) => notFound.cookies.set(c))
      return notFound
    }
  }
  return response
}

export const config = { matcher: ["/auth/:path*", "/account/:path*", "/admin/:path*"] }
