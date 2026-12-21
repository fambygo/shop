export type OrderStatus = "pending" | "paid" | "delivered" | "expired" | "canceled"

export type CredentialField = {
  label: string
  value: string
}

export const STATUS_META: Record<OrderStatus, { label: string; className: string }> = {
  pending: { label: "Unpaid", className: "bg-[var(--nb-yellow)] text-black" },
  paid: { label: "Paid", className: "bg-[var(--nb-blue)] text-black" },
  delivered: { label: "Delivered", className: "bg-[var(--nb-green)] text-black" },
  expired: { label: "Expired", className: "bg-muted text-muted-foreground" },
  canceled: { label: "Canceled", className: "bg-[var(--nb-pink)] text-black" }
}

export function getDisplayStatus(status: string, expiresAt: string): OrderStatus {
  if (status === "pending" && new Date(expiresAt).getTime() <= Date.now()) return "expired"
  if (status in STATUS_META) return status as OrderStatus
  return "pending"
}

export function parseCredentialFields(raw: unknown): CredentialField[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return []
    const label = "label" in entry && typeof entry.label === "string" ? entry.label : ""
    const value = "value" in entry && typeof entry.value === "string" ? entry.value : ""
    return label && value ? [{ label, value }] : []
  })
}

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC"
})

export function formatOrderDate(iso: string) {
  return `${dateTimeFormatter.format(new Date(iso))} UTC`
}

export const shortId = (id: string) => id.slice(0, 8)
