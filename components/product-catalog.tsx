"use client"

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger } from "@/components/ui/select"
import { ArrowUpDown, Search, X } from "lucide-react"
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

export type SortKey = "newest" | "price-asc" | "price-desc" | "name-asc"

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "newest", label: "Newest" },
  { key: "price-asc", label: "Price: Low to high" },
  { key: "price-desc", label: "Price: High to low" },
  { key: "name-asc", label: "Name: A–Z" }
]

export function ProductCatalog({
  products,
  initialQuery = "",
  initialSort = "newest"
}: {
  products: CatalogProduct[]
  initialQuery?: string
  initialSort?: SortKey
}) {
  const [query, setQuery] = useState(initialQuery)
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

    if (sort !== "newest") url.searchParams.set("sort", sort)
    else url.searchParams.delete("sort")

    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`)
  }, [query, sort])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const list = needle
      ? products.filter((p) => p.name.toLowerCase().includes(needle) || (p.description?.toLowerCase().includes(needle) ?? false))
      : products

    const sorted = [...list]
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price)
    else if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price)
    else if (sort === "name-asc") sorted.sort((a, b) => a.name.localeCompare(b.name))
    else sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    return sorted
  }, [products, query, sort])

  const hasChanges = query.trim().length > 0 || sort !== "newest"
  const currentSortLabel = SORT_OPTIONS.find((option) => option.key === sort)?.label ?? "Newest"

  const reset = () => {
    setQuery("")
    setSort("newest")
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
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
        <Select
          value={sort}
          onValueChange={(value) => {
            if (value) setSort(value as SortKey)
          }}
        >
          <SelectTrigger
            showIcon={false}
            aria-label={`Sort products (${currentSortLabel})`}
            title={`Sort: ${currentSortLabel}`}
            className={cn(
              "w-9 shrink-0 cursor-pointer justify-center p-0 data-[size=default]:h-9",
              sort !== "newest" && "bg-[var(--nb-yellow)]! text-black!"
            )}
          >
            <ArrowUpDown className="size-4" aria-hidden />
          </SelectTrigger>
          <SelectContent align="end" alignItemWithTrigger={false} className="w-48">
            <SelectGroup>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.key} value={option.key}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="font-mono">
          {filtered.length === products.length ? `${products.length} ${products.length === 1 ? "product" : "products"}` : `${filtered.length} of ${products.length}`}
        </span>
        {hasChanges && (
          <button type="button" onClick={reset} className="cursor-pointer font-semibold text-foreground underline underline-offset-2">
            Reset
          </button>
        )}
      </div>

      {filtered.length > 0 ? (
        <div className="grid w-full auto-rows-fr grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]">
          {filtered.map((p, index) => (
            <Card key={p.id} className="relative h-full [--card-spacing:--spacing(3)]">
              {p.src && (
                <Image
                  src={p.src}
                  alt={p.name}
                  sizes="(max-width: 640px) 50vw, 240px"
                  // The first row is visible right away
                  loading={index < 5 ? "eager" : "lazy"}
                />
              )}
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
              <CardDescription>Try a different search term.</CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={reset}>
              Clear search
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
