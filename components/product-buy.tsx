"use client"

import { formatPrice, MIN_PRICE_CENTS } from "@/lib/format"
import { Button } from "@/components/ui/button"
import { useBuy } from "@/lib/checkout"

export function ProductBuy({ id, price }: { id: string; price: number }) {
  const { buy, isLoading } = useBuy(id)

  return (
    <Button type="button" className="w-full" disabled={isLoading || price < MIN_PRICE_CENTS} onClick={buy}>
      Buy · {formatPrice(price)}
    </Button>
  )
}
