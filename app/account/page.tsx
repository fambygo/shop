import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CopyButton } from "@/components/copy-button"
import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { ChevronRight, Package, User } from "lucide-react"
import { Separator } from "@/components/ui/separator"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { LogoutButton } from "./logout-button"
import Link from "next/link"

export default async function ProtectedPage() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const email = data?.claims.email

  return (
    <div className="w-full max-w-sm flex flex-col mx-auto gap-2.5">
      <PageBreadcrumb items={[{ label: "Account", icon: User }]} />
      <div>
        <h1 className="text-xl">Manage your account</h1>
        <div className="flex items-center gap-1">
          <p className="min-w-0 truncate text-sm text-muted-foreground">{email}</p>
          {typeof email === "string" && email && <CopyButton value={email} label="email" variant="ghost" size="icon-xs" />}
        </div>
      </div>
      <Card className="gap-0 py-0">
        <Link href="/account/orders" className="flex items-center justify-between gap-2.5 px-4 py-3 transition-colors hover:bg-muted">
          <span className="flex items-center gap-2.5 font-medium">
            <Package className="size-4 shrink-0" />
            Orders
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      </Card>
      <LogoutButton />
    </div>
  )
}
