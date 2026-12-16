import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/server"
import Link from "next/link"

export default async function HomePage() {
  const supabase = await createClient()
  const { data: products } = await supabase
    .from("products")
    .select("id, slug, name, description, price, currency, image, updated_at")
    .eq("active", true)
    .order("created_at", { ascending: false })

  if (!products?.length) return <p className="text-sm text-muted-foreground">No products yet.</p>

  return (
    <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => {
        const src = p.image
          ? `${supabase.storage.from("products").getPublicUrl(p.image).data.publicUrl}?v=${encodeURIComponent(p.updated_at)}`
          : null
        const price = new Intl.NumberFormat("en-US", { style: "currency", currency: p.currency.toUpperCase() }).format(p.price / 100)

        return (
          <Link key={p.id} href={`/product/${p.slug}`}>
            <Card>
              {src && <img src={src} alt={p.name} className="aspect-square w-full object-cover" />}
              <CardHeader>
                <CardTitle>{p.name}</CardTitle>
                {p.description && <CardDescription className="line-clamp-2">{p.description}</CardDescription>}
              </CardHeader>
              <CardFooter className="font-mono">{price}</CardFooter>
            </Card>
          </Link>
        )
      })}
    </div>
  )
}
