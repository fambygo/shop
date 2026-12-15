"use client"

import { createClient } from "@/lib/supabase/client"
import { usePathname, useRouter } from "next/navigation"
import { type User } from "@supabase/supabase-js"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import Link from "next/link"

export function HeaderButton({ initialUser }: { initialUser: User | null }) {
  const [user, setUser] = useState(initialUser)
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    const guestOnly = pathname.startsWith("/auth/") && pathname !== "/auth/verify" && pathname !== "/auth/update-password"
    if (user && guestOnly) router.replace("/")
  }, [user, pathname, router])

  if (user) return <Button nativeButton={false} render={<Link href="/account" />}>Account</Button>
  else return <Button nativeButton={false} render={<Link href="/auth/sign-in" />}>Sign in</Button>
}
