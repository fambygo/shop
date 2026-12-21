"use client"

import { startProgress, stopProgress } from "@/lib/progress"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { RefreshCw } from "lucide-react"
import { useTransition } from "react"

export function RefreshOrdersButton() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const refresh = () => {
    startProgress()
    startTransition(() => {
      router.refresh()
    })
    setTimeout(stopProgress, 300)
  }

  return (
    <Button type="button" variant="outline" size="icon" disabled={isPending} onClick={refresh} aria-label="Refresh orders" className="shrink-0">
      <RefreshCw className={isPending ? "animate-spin" : undefined} />
    </Button>
  )
}
