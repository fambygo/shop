"use client"

import { Button } from "@/components/ui/button"
import { useBuy } from "@/lib/checkout"

export function BuyButton({ id, price, label = "Buy" }: { id: string; price: number; label?: string }) {
  const { buy, isLoading } = useBuy(id)

  return (
    <Button size="sm" className="relative z-10 shrink-0" disabled={isLoading || price <= 0} onClick={buy}>
      {label}
    </Button>
  )
}
