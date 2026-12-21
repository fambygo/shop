import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card"
import { formatOrderDate, getDisplayStatus, shortId, type OrderStatus } from "@/lib/orders"
import { OrderStatusBadge } from "@/components/order-status-badge"
import { ArrowLeft, ChevronRight } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { formatPrice } from "@/lib/format"
import Link from "next/link"
import { cn } from "cn"

type FilterKey = "waiting" | "delivered" | "pending" | "closed" | "all"

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "waiting", label: "Waiting" },
  { key: "delivered", label: "Delivered" },
  { key: "pending", label: "Unpaid" },
  { key: "closed", label: "Closed" },
  { key: "all", label: "All" }
]

const matchesFilter = (status: OrderStatus, filter: FilterKey) => {
  if (filter === "all") return true
  if (filter === "waiting") return status === "paid"
  if (filter === "closed") return status === "expired" || status === "canceled"
  return status === filter
}

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status: rawFilter } = await searchParams
  const filter: FilterKey = FILTERS.some((f) => f.key === rawFilter) ? (rawFilter as FilterKey) : "waiting"

  const supabase = await createClient()
  const { data: rawOrders, error } = await supabase
    .from("orders")
    .select("id, user_id, product_name, price_cents, status, expires_at, paid_at, delivered_at, created_at")
    .order("created_at", { ascending: false })

  const orders = (rawOrders ?? []).map((order) => ({
    ...order,
    displayStatus: getDisplayStatus(order.status, order.expires_at)
  }))

  const counts = Object.fromEntries(FILTERS.map((f) => [f.key, orders.filter((o) => matchesFilter(o.displayStatus, f.key)).length])) as Record<FilterKey, number>

  const visible = orders.filter((o) => matchesFilter(o.displayStatus, filter))
  if (filter === "waiting") {
    // Oldest paid orders first so the longest-waiting buyer is fulfilled next
    visible.sort((a, b) => new Date(a.paid_at ?? a.created_at).getTime() - new Date(b.paid_at ?? b.created_at).getTime())
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-3">
      <div className="flex flex-col gap-1">
        <Link href="/admin" className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground hover:underline">
          <ArrowLeft className="size-3.5" />
          Admin
        </Link>
        <h1 className="text-xl">Orders</h1>
        <p className="text-sm text-muted-foreground">Deliver credentials for paid orders or edit delivered ones.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => {
          const active = item.key === filter
          return (
            <Link
              key={item.key}
              href={item.key === "waiting" ? "/admin/orders" : `/admin/orders?status=${item.key}`}
              className={cn(
                "inline-flex items-center gap-1 border-2 border-border px-2.5 py-1 text-xs font-bold shadow-[2px_2px_0_0_var(--nb-shadow-color)] transition-colors",
                active ? "bg-[var(--nb-yellow)] text-black" : "bg-card hover:bg-muted"
              )}
            >
              {item.label}
              <span className="font-mono opacity-80">({counts[item.key]})</span>
            </Link>
          )
        })}
      </div>

      {error && <p className="text-sm text-destructive">Couldn&apos;t load orders: {error.message}</p>}

      {visible.map((order) => (
        <Card key={order.id} className="py-0">
          <Link href={`/admin/orders/${order.id}`} className="flex items-center justify-between gap-2.5 px-4 py-3 transition-colors hover:bg-muted">
            <CardContent className="min-w-0 flex-1 p-0">
              <div className="flex items-center gap-2">
                <CardTitle className="truncate">{order.product_name}</CardTitle>
                <OrderStatusBadge status={order.displayStatus} />
              </div>
              <CardDescription className="mt-1 truncate font-mono text-xs">
                #{shortId(order.id)} · {formatPrice(order.price_cents)} · {order.displayStatus === "paid" && order.paid_at ? `Paid ${formatOrderDate(order.paid_at)}` : formatOrderDate(order.created_at)}
              </CardDescription>
            </CardContent>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        </Card>
      ))}

      {!error && !visible.length && (
        <Card className="[--card-spacing:--spacing(4)]">
          <CardContent className="flex flex-col gap-1">
            <CardTitle className="text-sm">{filter === "waiting" ? "No paid orders waiting" : "No orders here"}</CardTitle>
            <CardDescription>{filter === "waiting" ? "All paid orders have credentials delivered." : "Try switching to another filter above."}</CardDescription>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
