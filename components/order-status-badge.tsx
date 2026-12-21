import { STATUS_META, type OrderStatus } from "@/lib/orders"
import { cn } from "cn"

export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const meta = STATUS_META[status]

  return (
    <span
      className={cn(
        "inline-flex min-w-20 shrink-0 items-center justify-center whitespace-nowrap border-2 border-border px-2 py-0.5 text-xs font-bold shadow-[2px_2px_0_0_var(--nb-shadow-color)]",
        meta.className,
        className
      )}
    >
      {meta.label}
    </span>
  )
}
