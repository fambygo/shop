"use client"

import { Button } from "@/components/ui/button"
import { useBuy } from "@/lib/checkout"

export function BuyButton({ id }: { id: string }) {
  const { buy, isLoading } = useBuy(id)

  return (
    <Button size="sm" className="relative z-10" disabled={isLoading} onClick={buy}>
      Buy
    </Button>
  )
}
