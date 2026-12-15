import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { LogoutButton } from "./logout-button"

export default async function ProtectedPage() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()

  return (
    <div className="w-full max-w-sm flex flex-col mx-auto gap-2.5">
      <div>
        <h1 className="text-xl">Manage your account</h1>
        <p className="text-sm text-muted-foreground">{data?.claims.email}</p>
      </div>
      <Card>
        
      </Card>
      <LogoutButton />
    </div>
  )
}
