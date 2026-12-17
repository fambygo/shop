"use client"

import { toast } from "sonner"
import { Button } from "@/components/ui/button"

export function BuyButton({ name }: { name: string }) {
  return (
    <Button size="sm" className="relative z-10" onClick={() => toast.info(`Checkout for ${name} is coming soon`)}>
      Buy
    </Button>
  )
}
