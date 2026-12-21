"use client"

import { Button } from "@/components/ui/button"
import { useBuy } from "@/lib/checkout"

export function BuyButton({ id, price }: { id: string; price: number }) {
  const { buy, isLoading } = useBuy(id)

  return (
    <Button size="sm" className="relative z-10" disabled={isLoading || price <= 0} onClick={buy}>
      Buy
    </Button>
  )
}
