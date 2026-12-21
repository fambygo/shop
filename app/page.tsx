import { ProductCatalog, type CatalogProduct, type SortKey } from "@/components/product-catalog"
import { createClient } from "@/lib/supabase/server"
import Link from "next/link"

const VALID_SORTS = new Set<SortKey>(["newest", "price-asc", "price-desc", "name-asc"])

export default async function HomePage({ searchParams }: { searchParams: Promise<{ q?: string; sort?: string }> }) {
  const { q, sort } = await searchParams
  const supabase = await createClient()
  const { data: products } = await supabase
    .from("products")
    .select("id, slug, name, description, price, image, updated_at, created_at")
    .eq("active", true)
    .order("created_at", { ascending: false })

  const items: CatalogProduct[] = (products ?? []).map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    price: p.price,
    src: p.image ? `${supabase.storage.from("products").getPublicUrl(p.image).data.publicUrl}?${new Date(p.updated_at).getTime()}` : null,
    createdAt: p.created_at
  }))

  const initialSort: SortKey = sort && VALID_SORTS.has(sort as SortKey) ? (sort as SortKey) : "newest"

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      {items.length > 0 ? (
        <ProductCatalog products={items} initialQuery={q ?? ""} initialSort={initialSort} />
      ) : (
        <p className="text-sm text-muted-foreground">No products yet.</p>
      )}
      <footer className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t-2 border-border pt-4 text-xs font-semibold text-muted-foreground">
        <Link href="/privacy" className="underline-offset-2 hover:text-foreground hover:underline">
          Privacy
        </Link>
        <Link href="/terms" className="underline-offset-2 hover:text-foreground hover:underline">
          Terms
        </Link>
        <Link href="/refund" className="underline-offset-2 hover:text-foreground hover:underline">
          Refund
        </Link>
      </footer>
    </div>
  )
}
