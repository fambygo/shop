"use client"

import { createClient } from "@/lib/supabase/client"
import { usePathname, useRouter } from "next/navigation"
import { type User } from "@supabase/supabase-js"
import { Button } from "@/components/ui/button"
import { useEffect, useRef, useState } from "react"
import { ShieldUser, UserRound } from "lucide-react"
import Link from "next/link"

export function HeaderButton({ initialUser, initialIsAdmin }: { initialUser: User | null; initialIsAdmin: boolean }) {
  const [user, setUser] = useState(initialUser)
  const [isAdmin, setIsAdmin] = useState(initialIsAdmin)
  const wasLoggedIn = useRef(!!initialUser)
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    wasLoggedIn.current = !!user
  }, [user])

  useEffect(() => {
    const supabase = createClient()

    // The cookie and auth events only say what is stored locally. A session revoked from another
    // device still looks valid there until its token expires, so ask the auth server instead.
    const verify = async () => {
      const { data, error } = await supabase.auth.getUser()
      if (data.user) {
        setUser(data.user)
        const { data: admin } = await supabase.rpc("is_admin")
        setIsAdmin(admin === true)
        return
      }
      if (!error) return

      const revoked = error.status === 401 || error.status === 403
      if (revoked || error.name === "AuthSessionMissingError") {
        const had = wasLoggedIn.current
        if (revoked) await supabase.auth.signOut({ scope: "local" })
        setUser(null)
        setIsAdmin(false)
        if (had) router.refresh()
      }
    }

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setUser(null)
        setIsAdmin(false)
      } else setTimeout(verify, 0)
    })

    const onVisible = () => {
      if (document.visibilityState === "visible") verify()
    }
    document.addEventListener("visibilitychange", onVisible)

    return () => {
      subscription.unsubscribe()
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [router])

  useEffect(() => {
    const guestOnly = pathname.startsWith("/auth/") && pathname !== "/auth/verify" && pathname !== "/auth/update-password"
    if (user && guestOnly) router.replace("/")
  }, [user, pathname, router])

  if (user)
    return (
      <div className="flex items-center gap-2.5">
        {isAdmin && (
          <Button size="icon" nativeButton={false} render={<Link href="/admin" aria-label="Admin" />}>
            <ShieldUser />
          </Button>
        )}
        <Button size="icon" nativeButton={false} render={<Link href="/account" aria-label="Account" />}>
          <UserRound />
        </Button>
      </div>
    )
  else return <Button nativeButton={false} render={<Link href="/auth/sign-in" />}>Sign in</Button>
}
