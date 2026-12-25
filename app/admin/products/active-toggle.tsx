"use client"

import { startProgress, stopProgress } from "@/lib/progress"
import { createClient } from "@/lib/supabase/client"
import { MIN_PRICE_CENTS } from "@/lib/format"
import { useRouter } from "next/navigation"
import { refreshProducts } from "@/lib/revalidate"
import { Switch } from "@/components/ui/switch"
import { messageOf } from "@/lib/error"
import { useState } from "react"
import { toast } from "sonner"

export function ActiveToggle({ id, name, price, active: initialActive }: { id: string; name: string; price: number; active: boolean }) {
  const router = useRouter()
  const [active, setActive] = useState(initialActive)
  const [isLoading, setIsLoading] = useState(false)

  const toggle = async (next: boolean) => {
    if (next && price < MIN_PRICE_CENTS) {
      toast.error("Price must be at least $0.70 before activating")
      return
    }
    const supabase = createClient()
    setIsLoading(true)
    startProgress()

    try {
      const { data, error } = await supabase.from("products").update({ active: next }).eq("id", id).select("id")
      if (error) throw error
      if (!data.length) throw new Error("Product not found or not allowed")
      setActive(next)
      toast.success(`${name} is now ${next ? "active" : "a draft"}`)
      await refreshProducts().catch(() => toast.error("Saved, but the shop may take a minute to update"))
      router.refresh()
    } catch (error: unknown) {
      toast.error(messageOf(error))
    } finally {
      // the page stays put, so no route change will finish the bar
      stopProgress()
      setIsLoading(false)
    }
  }

  return <Switch checked={active} onCheckedChange={toggle} disabled={isLoading} aria-label={`${name} active`} />
}
