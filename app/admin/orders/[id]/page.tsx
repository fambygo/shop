import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { formatOrderDate, getDisplayStatus, parseCredentialFields, shortId } from "@/lib/orders"
import { OrderStatusBadge } from "@/components/order-status-badge"
import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { Package, ReceiptText, Shield } from "lucide-react"
import { Separator } from "@/components/ui/separator"
import { CopyButton } from "@/components/copy-button"
import { createClient } from "@/lib/supabase/server"
import { DeliverForm } from "../deliver-form"
import { formatPrice } from "@/lib/format"
import { notFound } from "next/navigation"

function DetailRow({ label, value, copy }: { label: string; value: string; copy?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-2 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="inline-flex min-w-0 items-center gap-1 font-mono text-xs">
        <span className="truncate">{value}</span>
        {copy && <CopyButton value={value} label={label.toLowerCase()} variant="ghost" size="icon-xs" className="shrink-0" />}
      </span>
    </div>
  )
}

export default async function AdminOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: order } = await supabase
    .from("orders")
    .select("*, order_credentials(fields, delivered_at), paddle_events(event_id, event_type, occurred_at)")
    .eq("id", id)
    .maybeSingle()

  if (!order) notFound()

  const status = getDisplayStatus(order.status, order.expires_at)
  const fields = parseCredentialFields(order.order_credentials?.fields)
  const canDeliver = order.status === "paid" || order.status === "delivered"

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-3">
      <div className="flex flex-col gap-1">
        <PageBreadcrumb
          items={[
            { label: "Admin", href: "/admin", icon: Shield },
            { label: "Orders", href: "/admin/orders", icon: Package },
            { label: `#${shortId(order.id)}`, icon: ReceiptText }
          ]}
        />
        <div className="flex items-center justify-between gap-2">
          <h1 className="truncate text-xl">{order.product_name}</h1>
          <OrderStatusBadge status={status} />
        </div>
        <p className="font-mono text-sm text-muted-foreground">{formatPrice(order.price_cents)}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Order details</CardTitle>
          <CardDescription>Snapshot captured when the buyer checked out.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <DetailRow label="Order ID" value={order.id} copy />
          <DetailRow label="Buyer ID" value={order.user_id} copy />
          {order.paddle_transaction_id && <DetailRow label="Paddle txn" value={order.paddle_transaction_id} copy />}
          <Separator className="my-1" />
          <DetailRow label="Created" value={formatOrderDate(order.created_at)} />
          <DetailRow label="Expires" value={formatOrderDate(order.expires_at)} />
          {order.paid_at && <DetailRow label="Paid" value={formatOrderDate(order.paid_at)} />}
          {order.delivered_at && <DetailRow label="Delivered" value={formatOrderDate(order.delivered_at)} />}
        </CardContent>
      </Card>

      {canDeliver ? (
        <DeliverForm orderId={order.id} initialFields={fields} isDelivered={order.status === "delivered"} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Credentials locked</CardTitle>
            <CardDescription>Credentials can only be delivered after Paddle confirms payment for this order.</CardDescription>
          </CardHeader>
        </Card>
      )}

      {order.paddle_events.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Webhook events</CardTitle>
            <CardDescription>Logged by paddle-webhook.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {order.paddle_events.map((event) => (
              <div key={event.event_id} className="flex flex-col gap-1 border-2 border-border bg-muted px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                <div className="min-w-0">
                  <p className="truncate font-mono font-bold">{event.event_type}</p>
                  <p className="truncate font-mono text-muted-foreground">{event.event_id}</p>
                </div>
                <span className="shrink-0 text-muted-foreground">{formatOrderDate(event.occurred_at)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
