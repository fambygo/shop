import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatOrderDate, getDisplayStatus, parseCredentialFields, shortId, type OrderStatus } from "@/lib/orders"
import { OrderStatusBadge } from "@/components/order-status-badge"
import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { Separator } from "@/components/ui/separator"
import { CopyButton } from "@/components/copy-button"
import { PendingOrderActions } from "./order-actions"
import { BuyButton } from "@/components/buy-button"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { AlertTriangle, Package, User } from "lucide-react"
import { formatPrice, MIN_PRICE_CENTS } from "@/lib/format"
import { Image } from "@/components/image"
import { Fragment } from "react"
import Link from "next/link"
import { cn } from "cn"

type FilterKey = "pending" | "paid" | "delivered" | "closed" | "all"

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "delivered", label: "Delivered" },
  { key: "pending", label: "Unpaid" },
  { key: "paid", label: "Paid" },
  { key: "closed", label: "Closed" },
  { key: "all", label: "All" }
]

const matchesFilter = (status: OrderStatus, filter: FilterKey) => {
  if (filter === "all") return true
  if (filter === "closed") return status === "expired" || status === "canceled"
  return status === filter
}

export default async function AccountOrdersPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status: rawFilter } = await searchParams
  const supabase = await createClient()
  const {
    data: { user }
  } = await supabase.auth.getUser()

  const { data: rawOrders, error } = user
    ? await supabase
        .from("orders")
        .select("id, product_id, product_name, price_cents, status, expires_at, paid_at, delivered_at, created_at, order_credentials(fields, delivered_at), products(slug, image, updated_at, active, price)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
    : { data: null, error: null }

  const orders = rawOrders?.map((order) => ({
    ...order,
    displayStatus: getDisplayStatus(order.status, order.expires_at)
  }))

  const counts = Object.fromEntries(FILTERS.map((f) => [f.key, (orders ?? []).filter((o) => matchesFilter(o.displayStatus, f.key)).length])) as Record<FilterKey, number>
  const visibleFilters = FILTERS.filter((item) => item.key !== "pending" || counts.pending > 0)
  const filter: FilterKey = rawFilter && visibleFilters.some((f) => f.key === rawFilter) ? (rawFilter as FilterKey) : "delivered"
  const visible = (orders ?? []).filter((o) => matchesFilter(o.displayStatus, filter))
  const buildHref = (key: FilterKey) => (key === "delivered" ? "/account/orders" : `/account/orders?status=${key}`)

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-3">
      <div className="flex flex-col gap-1">
        <PageBreadcrumb
          items={[
            { label: "Account", href: "/account", icon: User },
            { label: "Orders", icon: Package }
          ]}
        />
        <h1 className="text-xl">Your orders</h1>
        <p className="text-sm text-muted-foreground">Track payments and access delivered credentials.</p>
      </div>

      {error && <p className="text-sm text-destructive">Couldn&apos;t load orders: {error.message}</p>}

      {orders && orders.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {visibleFilters.map((item) => {
            const active = item.key === filter
            return (
              <Link
                key={item.key}
                href={buildHref(item.key)}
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
      )}

      {counts.pending > 0 && (
        <Card className="bg-[var(--nb-yellow)] py-0 text-black">
          <CardContent className="flex items-start gap-2.5 px-4 py-3 text-sm font-semibold">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <p>
              {counts.pending === 1
                ? "You have an unpaid order. Pay or cancel it before placing a new order."
                : `You have ${counts.pending} unpaid orders. Pay or cancel them before placing a new order.`}
              {filter !== "pending" && (
                <>
                  {" "}
                  <Link href="/account/orders?status=pending" className="underline underline-offset-2">
                    View
                  </Link>
                </>
              )}
            </p>
          </CardContent>
        </Card>
      )}

      {visible.length > 0 && (
        <Card className="gap-0 py-0">
          {visible.map((order, index) => {
            const status = order.displayStatus
            const credentials = parseCredentialFields(order.order_credentials?.fields)
            const product = order.products
            const src = product?.image ? `${supabase.storage.from("products").getPublicUrl(product.image).data.publicUrl}?${new Date(product.updated_at).getTime()}` : null

            return (
              <Fragment key={order.id}>
                {index > 0 && <Separator />}
                <div className="flex flex-col gap-3 p-4">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {src && <Image src={src} alt={order.product_name} sizes="48px" className="size-12 shrink-0 border-2 border-border" />}
                        <div className="min-w-0">
                          <CardTitle className="truncate">
                            {product?.active ? (
                              <Link href={`/product/${product.slug}`} className="hover:underline">
                                {order.product_name}
                              </Link>
                            ) : (
                              order.product_name
                            )}
                          </CardTitle>
                          <CardDescription className="font-mono text-xs">{formatPrice(order.price_cents)}</CardDescription>
                        </div>
                      </div>
                      <OrderStatusBadge status={status} />
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1 font-mono">
                        #{shortId(order.id)}
                        <CopyButton value={order.id} label="order ID" variant="ghost" size="icon-xs" />
                      </span>
                      <span>{formatOrderDate(order.created_at)}</span>
                    </div>
                  </div>

                  {status === "pending" && (
                    <div className="flex flex-col gap-2.5">
                      <p className="text-xs text-muted-foreground">Expires {formatOrderDate(order.expires_at)}.</p>
                      <PendingOrderActions orderId={order.id} productName={order.product_name} />
                    </div>
                  )}

                  {status === "paid" && (
                    <p className="border-2 border-border bg-muted px-3 py-2 text-sm">Payment received. Your credentials are being prepared.</p>
                  )}

                  {status === "delivered" && (
                    <div className="flex flex-col gap-2">
                      <Separator />
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Credentials</p>
                        {credentials.length > 1 && (
                          <CopyButton value={credentials.map((f) => `${f.label}: ${f.value}`).join("\n")} label="all credentials" variant="ghost" size="xs">
                            Copy all
                          </CopyButton>
                        )}
                      </div>
                      {credentials.length > 0 ? (
                        <div className="flex flex-col gap-2">
                          {credentials.map((field, fieldIndex) => (
                            <div key={`${field.label}-${fieldIndex}`} className="flex items-center justify-between gap-2 border-2 border-border bg-muted px-3 py-2">
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-muted-foreground">{field.label}</p>
                                <p className="select-text break-all font-mono text-sm">{field.value}</p>
                              </div>
                              <CopyButton value={field.value} label={field.label} variant="outline" size="icon-sm" className="shrink-0" />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No credentials attached yet.</p>
                      )}
                    </div>
                  )}

                  {(status === "expired" || status === "canceled") && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        {status === "expired" ? "This unpaid order expired after 24 hours." : "You canceled this order."}
                      </span>
                      {product?.active && product.price >= MIN_PRICE_CENTS && <BuyButton id={order.product_id} price={product.price} label="Buy again" />}
                    </div>
                  )}
                </div>
              </Fragment>
            )
          })}
        </Card>
      )}

      {!error && orders && orders.length > 0 && !visible.length && (
        <Card className="[--card-spacing:--spacing(4)]">
          <CardContent className="flex flex-col gap-1">
            <CardTitle className="text-sm">
              {filter === "pending"
                ? "No unpaid orders"
                : filter === "paid"
                  ? "No paid orders waiting"
                  : filter === "delivered"
                    ? "No delivered orders yet"
                    : "No orders here"}
            </CardTitle>
            <CardDescription>Try switching to another filter above.</CardDescription>
          </CardContent>
        </Card>
      )}

      {orders && !orders.length && (
        <Card>
          <CardHeader>
            <CardTitle>No orders yet</CardTitle>
            <CardDescription>When you buy a product, your order and credentials will appear here.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button nativeButton={false} render={<Link href="/" />}>
              Browse products
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
