"use client"

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { startProgress, stopProgress } from "@/lib/progress"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { usePayOrder } from "@/lib/checkout"
import { useRouter } from "next/navigation"
import { messageOf } from "@/lib/error"
import { useState } from "react"
import { toast } from "sonner"

export function PendingOrderActions({ orderId, productName }: { orderId: string; productName: string }) {
  const router = useRouter()
  const { pay, isLoading: isPaying } = usePayOrder(orderId)
  const [isCanceling, setIsCanceling] = useState(false)
  const busy = isPaying || isCanceling

  const cancel = async () => {
    const supabase = createClient()
    setIsCanceling(true)
    startProgress()

    try {
      const { error } = await supabase.rpc("cancel_order", { p_order_id: orderId })
      if (error) {
        if (error.message.includes("order_not_cancelable")) throw new Error("This order can no longer be canceled")
        throw error
      }
      toast.success("Order canceled")
      router.refresh()
    } catch (error: unknown) {
      toast.error(messageOf(error))
      router.refresh()
    } finally {
      stopProgress()
      setIsCanceling(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" className="flex-1" disabled={busy} onClick={pay}>
        {isPaying ? "Opening..." : "Pay now"}
      </Button>
      <AlertDialog>
        <AlertDialogTrigger render={<Button type="button" variant="destructive" size="sm" disabled={busy} data-slot="button" />}>
          {isCanceling ? "Canceling..." : "Cancel"}
        </AlertDialogTrigger>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
            <AlertDialogDescription>Your unpaid order for {productName} will be canceled.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep order</AlertDialogCancel>
            <AlertDialogAction onClick={cancel}>Confirm</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
