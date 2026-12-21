import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { ChevronRight, Package, Shield } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import Link from "next/link"

export default function AdminPage() {
  return (
    <div className="w-full max-w-sm flex flex-col mx-auto gap-2.5">
      <PageBreadcrumb items={[{ label: "Admin", icon: Shield }]} />
      <div>
        <h1 className="text-xl">Admin</h1>
        <p className="text-sm text-muted-foreground">Only admins can see this page.</p>
      </div>
      <Card className="py-0">
        <Link href="/admin/orders" className="flex items-center justify-between gap-2.5 px-4 py-3 transition-colors hover:bg-muted">
          <span className="flex items-center gap-2.5 font-medium">
            <Package className="size-4 shrink-0" />
            Orders
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      </Card>
      <Button nativeButton={false} render={<Link href="/admin/products" />}>
        Manage products
      </Button>
    </div>
  )
}
