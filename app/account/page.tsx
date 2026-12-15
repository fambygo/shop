import { LogoutButton } from "./logout-button"
import { createClient } from "@/lib/supabase/server"

export default async function ProtectedPage() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()

  return (
    <div>
      <p>{data?.claims.email}</p>
      <LogoutButton />
    </div>
  )
}
