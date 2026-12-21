import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { BuyButton } from "@/components/buy-button"
import { createClient } from "@/lib/supabase/server"
import { formatPrice } from "@/lib/format"
import { Image } from "@/components/image"
import Link from "next/link"

export default async function HomePage() {
  const supabase = await createClient()
  const { data: products } = await supabase
    .from("products")
    .select("id, slug, name, description, price, image, updated_at")
    .eq("active", true)
    .order("created_at", { ascending: false })

  if (!products?.length) return <p className="text-sm text-muted-foreground">No products yet.</p>

  return (
    <div className="mx-auto grid w-full max-w-6xl auto-rows-fr grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]">
      {products.map((p) => {
        const src = p.image ? `${supabase.storage.from("products").getPublicUrl(p.image).data.publicUrl}?${new Date(p.updated_at).getTime()}` : null

        return (
          <Card key={p.id} className="relative h-full [--card-spacing:--spacing(3)]">
            {src && <Image src={src} alt={p.name} />}
            <CardHeader>
              <CardTitle className="line-clamp-2">
                <Link href={`/product/${p.slug}`} className="after:absolute after:inset-0">
                  {p.name}
                </Link>
              </CardTitle>
              {p.description && <CardDescription className="line-clamp-2">{p.description}</CardDescription>}
            </CardHeader>
            <CardFooter className="mt-auto flex items-center justify-between gap-2 font-mono">
              <span>{formatPrice(p.price)}</span>
              <BuyButton id={p.id} price={p.price} />
            </CardFooter>
          </Card>
        )
      })}
    </div>
  )
}
