"use client"

import { Button } from "@/components/ui/button"
import { formatPrice } from "@/lib/format"
import { useBuy } from "@/lib/checkout"

export function ProductBuy({ id, price }: { id: string; price: number }) {
  const { buy, isLoading } = useBuy(id)

  return (
    <Button type="button" className="w-full" disabled={isLoading} onClick={buy}>
      Buy · {formatPrice(price)}
    </Button>
  )
}
