import { ProductCatalog, type CatalogProduct, type PriceFilter, type SortKey } from "@/components/product-catalog"
import { createClient } from "@/lib/supabase/server"

const VALID_PRICES = new Set<PriceFilter>(["all", "under-10", "10-50", "50-plus"])
const VALID_SORTS = new Set<SortKey>(["newest", "price-asc", "price-desc", "name-asc"])

export default async function HomePage({ searchParams }: { searchParams: Promise<{ q?: string; price?: string; sort?: string }> }) {
  const { q, price, sort } = await searchParams
  const supabase = await createClient()
  const { data: products } = await supabase
    .from("products")
    .select("id, slug, name, description, price, image, updated_at, created_at")
    .eq("active", true)
    .order("created_at", { ascending: false })

  if (!products?.length) return <p className="text-sm text-muted-foreground">No products yet.</p>

  const items: CatalogProduct[] = products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    price: p.price,
    src: p.image ? `${supabase.storage.from("products").getPublicUrl(p.image).data.publicUrl}?${new Date(p.updated_at).getTime()}` : null,
    createdAt: p.created_at
  }))

  const initialPrice: PriceFilter = price && VALID_PRICES.has(price as PriceFilter) ? (price as PriceFilter) : "all"
  const initialSort: SortKey = sort && VALID_SORTS.has(sort as SortKey) ? (sort as SortKey) : "newest"

  return <ProductCatalog products={items} initialQuery={q ?? ""} initialPrice={initialPrice} initialSort={initialSort} />
}
