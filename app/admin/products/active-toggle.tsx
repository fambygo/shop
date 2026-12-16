"use client"

import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { messageOf } from "@/lib/error"
import { useState } from "react"
import { toast } from "sonner"

export function ActiveToggle({ id, name, active: initialActive }: { id: string; name: string; active: boolean }) {
  const router = useRouter()
  const [active, setActive] = useState(initialActive)
  const [isLoading, setIsLoading] = useState(false)

  const toggle = async () => {
    const supabase = createClient()
    const next = !active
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
    <Button size="sm" variant={active ? "default" : "outline"} aria-pressed={active} disabled={isLoading} onClick={toggle} className="w-16">
      {active ? "Active" : "Draft"}
    </Button>
  )
}
