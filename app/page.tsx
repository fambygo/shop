import { ProductCatalog, type CatalogProduct, type SortKey } from "@/components/product-catalog"
import { getProducts } from "@/lib/products"
import { Suspense } from "react"

const VALID_SORTS = new Set<SortKey>(["newest", "price-asc", "price-desc", "name-asc"])

type SearchParams = Promise<{ q?: string; sort?: string }>

async function FilteredCatalog({ items, searchParams }: { items: CatalogProduct[]; searchParams: SearchParams }) {
  const { q, sort } = await searchParams
  const initialSort: SortKey = sort && VALID_SORTS.has(sort as SortKey) ? (sort as SortKey) : "newest"
  return <ProductCatalog products={items} initialQuery={q ?? ""} initialSort={initialSort} />
}

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const items: CatalogProduct[] = await getProducts()

  return (
    <div className="mx-auto w-full max-w-6xl">
      {items.length > 0 ? (
        // The unfiltered list is prerendered; ?q= and ?sort= apply once the request arrives
        <Suspense fallback={<ProductCatalog products={items} />}>
          <FilteredCatalog items={items} searchParams={searchParams} />
        </Suspense>
      ) : (
        <p className="text-sm text-muted-foreground">No products yet.</p>
      )}
    </div>
  )
}
