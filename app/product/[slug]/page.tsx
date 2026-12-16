import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const supabase = await createClient()
  // RLS decides visibility: guests only get active products, admins can also preview drafts
  const { data: p } = await supabase.from("products").select("id, name, description, price, currency, image, active, updated_at").eq("slug", slug).maybeSingle()
  if (!p) notFound()

  const src = p.image ? `${supabase.storage.from("products").getPublicUrl(p.image).data.publicUrl}?v=${encodeURIComponent(p.updated_at)}` : null
  const price = new Intl.NumberFormat("en-US", { style: "currency", currency: p.currency.toUpperCase() }).format(p.price / 100)

  return (
    <Card className="w-full max-w-sm mx-auto">
      {src && <img src={src} alt={p.name} className="aspect-square w-full object-cover" />}
      <CardHeader>
        <CardTitle>{p.name}</CardTitle>
        {!p.active && <CardDescription>Draft: only admins can see this page</CardDescription>}
        {p.description && <CardDescription className="whitespace-pre-line">{p.description}</CardDescription>}
      </CardHeader>
      <CardFooter className="font-mono">{price}</CardFooter>
    </Card>
  )
}
