import { ChevronRight, Package, Shield, ShoppingBag } from "lucide-react"
import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { CopyButton } from "@/components/copy-button"
import { Separator } from "@/components/ui/separator"
import { createClient } from "@/lib/supabase/server"
import { Card } from "@/components/ui/card"
import Link from "next/link"

export default async function AdminPage() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const email = data?.claims.email

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-2.5">
      <PageBreadcrumb items={[{ label: "Admin", icon: Shield }]} />
      <div>
        <h1 className="text-xl">Manage your shop</h1>
        <div className="flex items-center gap-1">
          <p className="min-w-0 truncate text-sm text-muted-foreground">{email}</p>
          {typeof email === "string" && email && <CopyButton value={email} label="email" variant="ghost" size="icon-xs" />}
        </div>
      </div>
      <Card className="gap-0 py-0">
        <Link href="/admin/products" className="flex items-center justify-between gap-2.5 px-4 py-3 transition-colors hover:bg-muted">
          <span className="flex items-center gap-2.5 font-medium">
            <ShoppingBag className="size-4 shrink-0" />
            Products
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
        <Separator />
        <Link href="/admin/orders" className="flex items-center justify-between gap-2.5 px-4 py-3 transition-colors hover:bg-muted">
          <span className="flex items-center gap-2.5 font-medium">
            <Package className="size-4 shrink-0" />
            Orders
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      </Card>
    </div>
  )
}
