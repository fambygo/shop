"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react"
import { startProgress, stopProgress } from "@/lib/progress"
import { type CredentialField } from "@/lib/orders"
import { createClient } from "@/lib/supabase/client"
import { CopyButton } from "@/components/copy-button"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { type SubmitEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { messageOf } from "@/lib/error"
import { toast } from "sonner"

type EditableRow = CredentialField & { id: string }

const makeRow = (label = "", value = ""): EditableRow => ({ id: crypto.randomUUID(), label, value })

const ERROR_MESSAGES: Record<string, string> = {
  not_admin: "Only admins can deliver orders",
  order_not_found: "Order not found",
  order_not_paid: "Credentials can only be delivered for paid orders",
  bad_fields: "Every field needs both a label and a value"
}

export function DeliverForm({ orderId, initialFields, isDelivered }: { orderId: string; initialFields: CredentialField[]; isDelivered: boolean }) {
  const router = useRouter()
  const [rows, setRows] = useState<EditableRow[]>(() =>
    initialFields.length ? initialFields.map((f) => makeRow(f.label, f.value)) : [makeRow("Email"), makeRow("Password")]
  )
  const [isLoading, setIsLoading] = useState(false)

  const updateRow = (id: string, patch: Partial<CredentialField>) => {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)))
  }

  const moveRow = (index: number, delta: -1 | 1) => {
    setRows((current) => {
      const target = index + delta
      if (target < 0 || target >= current.length) return current
      const next = [...current]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return next
    })
  }

  const removeRow = (id: string) => {
    setRows((current) => (current.length > 1 ? current.filter((row) => row.id !== id) : current))
  }

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()

    const cleaned = rows.map((row) => ({ label: row.label.trim(), value: row.value.trim() }))
    if (!cleaned.length || cleaned.some((f) => !f.label || !f.value)) {
      toast.error("Every field needs both a label and a value")
      return
    }

    const supabase = createClient()
    setIsLoading(true)
    startProgress()

    try {
      const { error } = await supabase.rpc("deliver_order", { p_order_id: orderId, p_fields: cleaned })
      if (error) {
        const match = Object.keys(ERROR_MESSAGES).find((code) => error.message.includes(code))
        throw new Error(match ? ERROR_MESSAGES[match] : error.message)
      }
      toast.success(isDelivered ? "Credentials updated" : "Order marked as delivered")
      router.refresh()
    } catch (error: unknown) {
      toast.error(messageOf(error))
    } finally {
      stopProgress()
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isDelivered ? "Edit credentials" : "Deliver credentials"}</CardTitle>
        <CardDescription>Rows are shown to the buyer in this exact order.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            {rows.map((row, index) => (
              <div key={row.id} className="flex flex-col gap-2.5 border-2 border-border bg-muted p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-muted-foreground">Field {index + 1}</span>
                  <div className="flex items-center gap-2 [--nb-lift:-1px] [--nb-offset-hover:4px_4px_0_0] [--nb-offset:var(--nb-offset-sm)] [--nb-press:2px]">
                    <Button type="button" variant="outline" size="icon-sm" disabled={isLoading || index === 0} onClick={() => moveRow(index, -1)} aria-label={`Move field ${index + 1} up`}>
                      <ArrowUp />
                    </Button>
                    <Button type="button" variant="outline" size="icon-sm" disabled={isLoading || index === rows.length - 1} onClick={() => moveRow(index, 1)} aria-label={`Move field ${index + 1} down`}>
                      <ArrowDown />
                    </Button>
                    <Button type="button" variant="destructive" size="icon-sm" disabled={isLoading || rows.length <= 1} onClick={() => removeRow(row.id)} aria-label={`Remove field ${index + 1}`}>
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                <Field>
                  <FieldLabel htmlFor={`label-${row.id}`}>Label</FieldLabel>
                  <Input id={`label-${row.id}`} required placeholder="e.g. Email" value={row.label} onChange={(e) => updateRow(row.id, { label: e.target.value })} />
                </Field>
                <Field>
                  <FieldLabel htmlFor={`value-${row.id}`}>Value</FieldLabel>
                  <div className="flex items-center gap-2">
                    <Input id={`value-${row.id}`} required className="font-mono" placeholder="Credential value" value={row.value} onChange={(e) => updateRow(row.id, { value: e.target.value })} />
                    {row.value.trim() && <CopyButton value={row.value.trim()} label={row.label.trim() || "value"} variant="outline" size="icon" className="shrink-0" />}
                  </div>
                </Field>
              </div>
            ))}

            <Button type="button" variant="outline" disabled={isLoading} onClick={() => setRows((current) => [...current, makeRow()])}>
              <Plus />
              Add field
            </Button>

            <Field>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Saving..." : isDelivered ? "Save changes" : "Deliver order"}
              </Button>
              <FieldDescription>{isDelivered ? "Changes appear immediately in the buyer's order history." : "Marks the order as delivered and reveals these credentials to the buyer."}</FieldDescription>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
