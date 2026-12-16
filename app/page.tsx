import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/server"
import { formatPrice } from "@/lib/format"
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
    <div className="grid auto-rows-fr grid-cols-2 gap-2.5 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => {
        const src = p.image
          ? `${supabase.storage.from("products").getPublicUrl(p.image).data.publicUrl}?v=${encodeURIComponent(p.updated_at)}`
          : null

        return (
          <Link key={p.id} href={`/product/${p.slug}`} className="block h-full">
            <Card className="h-full [--card-spacing:--spacing(3)]">
              {src && <img src={src} alt={p.name} className="aspect-square w-full object-cover" />}
              <CardHeader>
                <CardTitle className="line-clamp-2">{p.name}</CardTitle>
                {p.description && <CardDescription className="line-clamp-2">{p.description}</CardDescription>}
              </CardHeader>
              <CardFooter className="mt-auto font-mono">{formatPrice(p.price, p.currency)}</CardFooter>
            </Card>
          </Link>
        )
      })}
    </div>
  )
}
