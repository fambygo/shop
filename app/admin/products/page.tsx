import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default async function AdminProductsPage() {
  const supabase = await createClient()
  const { data: products, error } = await supabase.from("products").select("id, name, slug, price, currency, active").order("created_at", { ascending: false })

  return (
    <div className="w-full max-w-sm flex flex-col mx-auto gap-2.5">
      <div>
        <h1 className="text-xl">Products</h1>
        <p className="text-sm text-muted-foreground">Drafts are only visible to admins.</p>
      </div>
      <Button nativeButton={false} render={<Link href="/admin/products/new" />}>
        New product
      </Button>
      {error && <p className="text-sm text-destructive">Couldn&apos;t load products: {error.message}</p>}
      {products?.map((p) => (
        <Link key={p.id} href={`/admin/products/${p.id}`}>
          <Card>
            <CardHeader>
              <CardTitle>{p.name}</CardTitle>
              <CardDescription>
                {p.slug} · {new Intl.NumberFormat("en-US", { style: "currency", currency: p.currency.toUpperCase() }).format(p.price / 100)} · {p.active ? "Active" : "Draft"}
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
      ))}
      {products && !products.length && <p className="text-sm text-muted-foreground">No products yet.</p>}
    </div>
  )
}
