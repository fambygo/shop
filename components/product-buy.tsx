"use client"

import { MinusIcon, PlusIcon } from "lucide-react"
import { ButtonGroup, ButtonGroupText } from "@/components/ui/button-group"
import { Button } from "@/components/ui/button"
import { formatPrice } from "@/lib/format"
import { useState } from "react"
import { toast } from "sonner"

const MAX_QUANTITY = 99

export function ProductBuy({ name, price }: { name: string; price: number }) {
  const [quantity, setQuantity] = useState(1)

  return (
    <div className="flex w-full items-stretch gap-3">
      <ButtonGroup className="shrink-0">
        <Button type="button" variant="outline" size="icon" aria-label="Decrease quantity" disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))}>
          <MinusIcon />
        </Button>
        <ButtonGroupText className="min-w-12 justify-center bg-input tabular-nums" aria-live="polite">
          {quantity}
        </ButtonGroupText>
        <Button type="button" variant="outline" size="icon" aria-label="Increase quantity" disabled={quantity >= MAX_QUANTITY} onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}>
          <PlusIcon />
        </Button>
      </ButtonGroup>
      <Button type="button" className="flex-1" onClick={() => toast.info(`Checkout for ${quantity} × ${name} is coming soon`)}>
        Buy · {formatPrice(price * quantity)}
      </Button>
    </div>
  )
}
