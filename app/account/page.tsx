import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CopyButton } from "@/components/copy-button"
import { Separator } from "@/components/ui/separator"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { LogoutButton } from "./logout-button"

export default async function ProtectedPage() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const email = data?.claims.email

  return (
    <div className="w-full max-w-sm flex flex-col mx-auto gap-2.5">
      <div>
        <h1 className="text-xl">Manage your account</h1>
        <div className="flex items-center gap-1">
          <p className="min-w-0 truncate text-sm text-muted-foreground">{email}</p>
          {typeof email === "string" && email && <CopyButton value={email} label="email" variant="ghost" size="icon-xs" />}
        </div>
      </div>
      <Card>
        
      </Card>
      <LogoutButton />
    </div>
  )
}
