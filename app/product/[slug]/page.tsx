import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { ProductBuy } from "@/components/product-buy"
import { createClient } from "@/lib/supabase/server"
import { formatPrice } from "@/lib/format"
import { Image } from "@/components/image"
import { notFound } from "next/navigation"

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = await createClient()
  // Drafts are 404 for everyone here, admins included (RLS alone would let admins through)
  const { data: p } = await supabase.from("products").select("id, name, description, price, image, updated_at").eq("slug", slug).eq("active", true).maybeSingle()
  if (!p) notFound()

  const src = p.image ? `${supabase.storage.from("products").getPublicUrl(p.image).data.publicUrl}?${new Date(p.updated_at).getTime()}` : null

  return (
    <Card className="w-full max-w-sm mx-auto">
      {src && <Image src={src} alt={p.name} loading="eager" />}
      <CardHeader>
        <CardTitle>{p.name}</CardTitle>
        {p.description && <CardDescription className="whitespace-pre-line">{p.description}</CardDescription>}
      </CardHeader>
      <CardFooter className="flex-col items-stretch gap-3 font-mono">
        <span>{formatPrice(p.price)}</span>
        <ProductBuy name={p.name} price={p.price} />
      </CardFooter>
    </Card>
  )
}
