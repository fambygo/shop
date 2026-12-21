import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { CopyButton } from "@/components/copy-button"
import { ProductBuy } from "@/components/product-buy"
import { createClient } from "@/lib/supabase/server"
import { ShoppingBag } from "lucide-react"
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
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <PageBreadcrumb items={[{ label: p.name, icon: ShoppingBag }]} />
      <Card className="w-full">
        {src && <Image src={src} alt={p.name} loading="eager" />}
        <CardHeader>
          <CardTitle>{p.name}</CardTitle>
          {p.description && <CardDescription className="whitespace-pre-line">{p.description}</CardDescription>}
        </CardHeader>
        <CardFooter className="flex-col items-stretch gap-3 font-mono">
          <div className="flex items-center justify-between gap-2">
            <span>{formatPrice(p.price)}</span>
            <CopyButton value={`/product/${slug}`} label="product link" asUrl variant="outline" size="sm">
              Copy link
            </CopyButton>
          </div>
          <ProductBuy id={p.id} price={p.price} />
        </CardFooter>
      </Card>
    </div>
  )
}
