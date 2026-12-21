"use client"

import { startProgress, stopProgress } from "@/lib/progress"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { messageOf } from "@/lib/error"
import { useState } from "react"
import { toast } from "sonner"

const MESSAGES: Record<string, string> = {
  too_many_open_orders: "You already have an unpaid order. Pay or cancel it first",
  product_unavailable: "This product is no longer available",
  amount_too_low: "Orders must be at least $0.70 USD",
  order_not_found: "Order not found",
  order_not_open: "This order is no longer open for payment",
  paddle_error: "The payment provider is unavailable right now. Please try again"
}

class SignInRequired extends Error {}

class CheckoutError extends Error {
  constructor(
    message: string,
    readonly code?: string
  ) {
    super(message)
  }
}

async function findOpenOrder(productId: string) {
  const supabase = createClient()
  const {
    data: { user }
  } = await supabase.auth.getUser()
  if (!user) throw new SignInRequired()

  const { data } = await supabase
    .from("orders")
    .select("id")
    .eq("user_id", user.id)
    .eq("product_id", productId)
    .eq("status", "pending")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  return data?.id ?? null
}

// Creates the order and the Paddle transaction on the server, returns the page that opens Paddle's checkout
async function createCheckoutUrl(body: { productId: string } | { orderId: string }) {
  const { data, error } = await createClient().functions.invoke("create-paddle-checkout", { body })

  if (error) {
    // Non-2xx replies carry our error code as JSON, e.g. { "error": "too_many_open_orders" }
    let code: string | undefined
    const response = (error as { context?: unknown }).context
    if (response instanceof Response) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null
      code = payload?.error
    }
    if (code === "not_signed_in") throw new SignInRequired()
    throw new CheckoutError((code && MESSAGES[code]) || "Couldn't start checkout. Please try again", code)
  }

  if (!data?.transactionId) throw new CheckoutError("Couldn't start checkout. Please try again")
  return `/pay?_ptxn=${encodeURIComponent(data.transactionId)}`
}

export function useBuy(productId: string) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const buy = async () => {
    setIsLoading(true)
    startProgress()

    try {
      const existingOrderId = await findOpenOrder(productId)
      if (existingOrderId) {
        try {
          // Full page load on purpose: Paddle.js opens the checkout when /pay loads with ?_ptxn=
          window.location.assign(await createCheckoutUrl({ orderId: existingOrderId }))
          return
        } catch (error: unknown) {
          // If the order expired or was canceled between lookup and invoke, create a fresh order instead
          if (!(error instanceof CheckoutError && error.code === "order_not_open")) throw error
        }
      }
      // Full page load on purpose: Paddle.js opens the checkout when /pay loads with ?_ptxn=
      window.location.assign(await createCheckoutUrl({ productId }))
    } catch (error: unknown) {
      if (error instanceof SignInRequired) {
        toast.info("Sign in to buy")
        // the route change finishes the bar
        router.push("/auth/sign-in")
        return
      }
      stopProgress()
      toast.error(messageOf(error))
      setIsLoading(false)
    }
  }

  return { buy, isLoading }
}

export function usePayOrder(orderId: string) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const pay = async () => {
    setIsLoading(true)
    startProgress()

    try {
      // Full page load on purpose: Paddle.js opens the checkout when /pay loads with ?_ptxn=
      window.location.assign(await createCheckoutUrl({ orderId }))
    } catch (error: unknown) {
      if (error instanceof SignInRequired) {
        toast.info("Sign in to pay")
        router.push("/auth/sign-in")
        return
      }
      stopProgress()
      toast.error(messageOf(error))
      setIsLoading(false)
      router.refresh()
    }
  }

  return { pay, isLoading }
}
