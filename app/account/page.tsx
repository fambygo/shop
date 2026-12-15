import { redirect } from "next/navigation"

import { LogoutButton } from "./logout-button"
import { createClient } from "@/lib/supabase/server"

export default async function ProtectedPage() {
  const supabase = await createClient()

  const { data, error } = await supabase.auth.getClaims()
  if (error || !data?.claims) {
    redirect("/auth/sign-in")
  }

  return (
    <div>
      <p>{data.claims.email}</p>
      <LogoutButton />
    </div>
  )
}
