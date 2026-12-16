"use client"

import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { Switch } from "@/components/ui/switch"
import { messageOf } from "@/lib/error"
import { useState } from "react"
import { toast } from "sonner"

export function ActiveToggle({ id, name, active: initialActive }: { id: string; name: string; active: boolean }) {
  const router = useRouter()
  const [active, setActive] = useState(initialActive)
  const [isLoading, setIsLoading] = useState(false)

  const toggle = async (next: boolean) => {
    const supabase = createClient()
    setIsLoading(true)

    try {
      const { data, error } = await supabase.from("products").update({ active: next }).eq("id", id).select("id")
      if (error) throw error
      if (!data.length) throw new Error("Product not found or not allowed")
      setActive(next)
      toast.success(`${name} is now ${next ? "active" : "a draft"}`)
      router.refresh()
    } catch (error: unknown) {
      toast.error(messageOf(error))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex items-center gap-2">
      <span className="w-10 text-right text-sm text-muted-foreground">{active ? "Active" : "Draft"}</span>
      <Switch checked={active} onCheckedChange={toggle} disabled={isLoading} aria-label={`${name} active`} />
    </div>
  )
}
