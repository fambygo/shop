"use client"

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Search, SlidersHorizontal, X } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { BuyButton } from "@/components/buy-button"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatPrice } from "@/lib/format"
import { Image } from "@/components/image"
import Link from "next/link"
import { cn } from "cn"

export type CatalogProduct = {
  id: string
  slug: string
  name: string
  description: string | null
  price: number
  src: string | null
  createdAt: string
}

export type PriceFilter = "all" | "under-10" | "10-50" | "50-plus"
export type SortKey = "newest" | "price-asc" | "price-desc" | "name-asc"

const PRICE_FILTERS: { key: PriceFilter; label: string }[] = [
  { key: "all", label: "All prices" },
  { key: "under-10", label: "Under $10" },
  { key: "10-50", label: "$10–$50" },
  { key: "50-plus", label: "$50+" }
]

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "newest", label: "Newest" },
  { key: "price-asc", label: "Price: Low to high" },
  { key: "price-desc", label: "Price: High to low" },
  { key: "name-asc", label: "Name: A–Z" }
]

const matchesPrice = (cents: number, filter: PriceFilter) => {
  if (filter === "under-10") return cents < 1000
  if (filter === "10-50") return cents >= 1000 && cents <= 5000
  if (filter === "50-plus") return cents > 5000
  return true
}

export function ProductCatalog({
  products,
  initialQuery = "",
  initialPrice = "all",
  initialSort = "newest"
}: {
  products: CatalogProduct[]
  initialQuery?: string
  initialPrice?: PriceFilter
  initialSort?: SortKey
}) {
  const [query, setQuery] = useState(initialQuery)
  const [priceFilter, setPriceFilter] = useState<PriceFilter>(initialPrice)
  const [sort, setSort] = useState<SortKey>(initialSort)
  const didMount = useRef(false)

  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true
      return
    }
    const url = new URL(window.location.href)
    const trimmed = query.trim()
    if (trimmed) url.searchParams.set("q", trimmed)
    else url.searchParams.delete("q")

    if (priceFilter !== "all") url.searchParams.set("price", priceFilter)
    else url.searchParams.delete("price")

    if (sort !== "newest") url.searchParams.set("sort", sort)
    else url.searchParams.delete("sort")

    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`)
  }, [query, priceFilter, sort])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const list = products.filter((p) => {
      if (!matchesPrice(p.price, priceFilter)) return false
      if (!needle) return true
      return p.name.toLowerCase().includes(needle) || (p.description?.toLowerCase().includes(needle) ?? false)
    })

    const sorted = [...list]
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price)
    else if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price)
    else if (sort === "name-asc") sorted.sort((a, b) => a.name.localeCompare(b.name))
    else sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    return sorted
  }, [products, query, priceFilter, sort])

  const hasFilters = query.trim().length > 0 || priceFilter !== "all" || sort !== "newest"

  const reset = () => {
    setQuery("")
    setPriceFilter("all")
    setSort("newest")
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            inputMode="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products..."
            aria-label="Search products"
            className="h-9 pr-8 pl-8"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-4 shrink-0 text-muted-foreground sm:hidden" aria-hidden />
          <label htmlFor="product-sort" className="sr-only">
            Sort products
          </label>
          <select
            id="product-sort"
            data-slot="native-select"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="h-9 w-full cursor-pointer px-2.5 text-sm font-semibold outline-none sm:w-48"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by price">
          {PRICE_FILTERS.map((item) => {
            const active = item.key === priceFilter
            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={active}
                onClick={() => setPriceFilter(item.key)}
                className={cn(
                  "cursor-pointer border-2 border-border px-2.5 py-1 text-xs font-bold shadow-[2px_2px_0_0_var(--nb-shadow-color)] transition-colors",
                  active ? "bg-[var(--nb-yellow)] text-black" : "bg-card hover:bg-muted"
                )}
              >
                {item.label}
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-mono">
            {filtered.length === products.length ? `${products.length} ${products.length === 1 ? "product" : "products"}` : `${filtered.length} of ${products.length}`}
          </span>
          {hasFilters && (
            <button type="button" onClick={reset} className="cursor-pointer font-semibold text-foreground underline underline-offset-2">
              Reset
            </button>
          )}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid w-full auto-rows-fr grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]">
          {filtered.map((p) => (
            <Card key={p.id} className="relative h-full [--card-spacing:--spacing(3)]">
              {p.src && <Image src={p.src} alt={p.name} />}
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
          ))}
        </div>
      ) : (
        <Card className="[--card-spacing:--spacing(4)]">
          <CardContent className="flex flex-col items-start gap-2.5">
            <div>
              <CardTitle>No matching products</CardTitle>
              <CardDescription>Try a different search term or price range.</CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={reset}>
              Clear filters
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
