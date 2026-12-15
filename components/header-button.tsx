"use client"

import { createClient } from "@/lib/supabase/client"
import { type User } from "@supabase/supabase-js"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import Link from "next/link"

export function HeaderButton({ initialUser }: { initialUser: User | null }) {
  const [user, setUser] = useState(initialUser)

  useEffect(() => {
    const supabase = createClient()
    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  if (user) return <Button nativeButton={false} render={<Link href="/account" />}>Account</Button>
  else return <Button nativeButton={false} render={<Link href="/auth/sign-in" />}>Sign in</Button>
}
