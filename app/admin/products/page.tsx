import { Card, CardDescription, CardTitle } from "@/components/ui/card"
import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { CopyButton } from "@/components/copy-button"
import { Separator } from "@/components/ui/separator"
import { Shield, ShoppingBag } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { ActiveToggle } from "./active-toggle"
import { formatPrice } from "@/lib/format"
import { Button } from "@/components/ui/button"
import { Fragment } from "react"
import Link from "next/link"

export default async function AdminProductsPage() {
  const supabase = await createClient()
  const { data: products, error } = await supabase.from("products").select("id, name, slug, price, active").order("created_at", { ascending: false })

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-2.5">
      <PageBreadcrumb
        items={[
          { label: "Admin", href: "/admin", icon: Shield },
          { label: "Products", icon: ShoppingBag }
        ]}
      />
      <div>
        <h1 className="text-xl">Products</h1>
        <p className="text-sm text-muted-foreground">Drafts are only visible to admins.</p>
      </div>
      <Button nativeButton={false} render={<Link href="/admin/products/new" />}>
        New product
      </Button>
      {error && <p className="text-sm text-destructive">Couldn&apos;t load products: {error.message}</p>}
      {products && products.length > 0 && (
        <Card className="gap-0 py-0">
          {products.map((p, index) => (
            <Fragment key={p.id}>
              {index > 0 && <Separator />}
              <div className="flex items-center justify-between gap-2.5 px-4 py-3">
                <Link href={`/admin/products/${p.id}`} className="min-w-0 flex-1">
                  <CardTitle className="truncate">{p.name}</CardTitle>
                  <CardDescription className="truncate">
                    {p.slug} · {formatPrice(p.price)}
                  </CardDescription>
                </Link>
                {p.active && <CopyButton value={`/product/${p.slug}`} label="product link" asUrl variant="ghost" size="icon-xs" />}
                <ActiveToggle id={p.id} name={p.name} price={p.price} active={p.active} />
              </div>
            </Fragment>
          ))}
        </Card>
      )}
      {products && !products.length && <p className="text-sm text-muted-foreground">No products yet.</p>}
    </div>
  )
}
