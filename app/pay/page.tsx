"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { useEffect, useState, type ReactNode } from "react"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { CreditCard } from "lucide-react"
import { useTheme } from "next-themes"
import Link from "next/link"

const paddleClientToken = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN!
const paddleEnv = process.env.NEXT_PUBLIC_PADDLE_ENV!

type PaddleEvent = { name?: string }
type CheckoutSettings = {
  displayMode: "inline"
  variant: "one-page"
  theme: "light" | "dark"
  locale: string
  frameTarget: string
  frameInitialHeight: string
  frameStyle: string
}
type PaddleJs = {
  Environment: { set: (environment: "sandbox" | "production") => void }
  Initialize: (options: { token: string; eventCallback?: (event: PaddleEvent) => void; checkout?: { settings: CheckoutSettings } }) => void
  Checkout: { open: (options: { transactionId: string; settings?: CheckoutSettings }) => void }
}

declare global {
  interface Window {
    Paddle?: PaddleJs
  }
}

const SCRIPT_SRC = "https://cdn.paddle.com/paddle/v2/paddle.js"
// Paddle draws the inline checkout inside the element with this class
const FRAME_CLASS = "checkout-container"

// Paddle.js is initialised once per page load; these outlive the component so a revisit doesn't initialise it twice
let initialized = false
let openedFor: string | null = null
let onEvent: ((event: PaddleEvent) => void) | null = null

type Status = "opening" | "ready" | "paid" | "error"

function Message({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <PageBreadcrumb items={[{ label: "Checkout", icon: CreditCard }]} />
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="font-medium text-lg tracking-normal">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        {children && <CardContent className="flex flex-col gap-2.5">{children}</CardContent>}
      </Card>
    </div>
  )
}

export default function Page() {
  const params = useSearchParams()
  // The app links with ?txn= and opens the checkout itself. Paddle's own payment links use ?_ptxn=, which
  // Paddle.js opens automatically, behind its full-screen loader.
  const paymentLinkId = params.get("_ptxn")
  const transactionId = params.get("txn") ?? paymentLinkId
  const { resolvedTheme } = useTheme()
  const [status, setStatus] = useState<Status>("opening")

  useEffect(() => {
    // Wait until the site theme is known so the checkout opens in the matching light or dark mode
    if (!transactionId || !resolvedTheme) return
    let cancelled = false

    onEvent = (event) => {
      if (event.name === "checkout.completed") setStatus("paid")
      else if (event.name === "checkout.loaded") setStatus((current) => (current === "paid" ? current : "ready"))
    }

    const start = () => {
      if (cancelled) return
      const paddle = window.Paddle
      if (!paddle || !paddleClientToken) {
        setStatus("error")
        return
      }
      if (openedFor === transactionId) return
      openedFor = transactionId

      const settings: CheckoutSettings = {
        displayMode: "inline",
        variant: "one-page",
        theme: resolvedTheme === "dark" ? "dark" : "light",
        locale: "en",
        frameTarget: FRAME_CLASS,
        frameInitialHeight: "450",
        frameStyle: "width: 100%; min-width: 312px; background-color: transparent; border: none;"
      }

      if (!initialized) {
        initialized = true
        if (paddleEnv === "sandbox") paddle.Environment.set("sandbox")
        paddle.Initialize({ token: paddleClientToken, eventCallback: (event) => onEvent?.(event), checkout: { settings } })
        // Initialize already opened a payment link
        if (paymentLinkId) return
      }
      paddle.Checkout.open({ transactionId, settings })
    }

    if (window.Paddle) {
      start()
    } else {
      const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT_SRC}"]`)
      const script = existing ?? Object.assign(document.createElement("script"), { src: SCRIPT_SRC, async: true })
      script.addEventListener("load", start)
      script.addEventListener("error", () => {
        if (!cancelled) setStatus("error")
      })
      if (!existing) document.body.appendChild(script)
    }

    return () => {
      cancelled = true
      onEvent = null
    }
  }, [transactionId, paymentLinkId, resolvedTheme])

  const shop = (
    <Button variant="outline" nativeButton={false} render={<Link href="/" />}>
      Continue shopping
    </Button>
  )

  if (!transactionId) return <Message title="Nothing to pay" description="This payment link is missing its order.">{shop}</Message>

  if (status === "paid")
    return (
      <Message title="Payment received" description="Thank you! Your order is being prepared.">
        <Button nativeButton={false} render={<Link href="/account/orders" />}>
          View orders
        </Button>
        {shop}
      </Message>
    )

  if (status === "error") {
    return (
      <Message title="Couldn't open checkout" description="Reload the page to try again.">
        <Button onClick={() => window.location.reload()}>Reload</Button>
        {shop}
      </Message>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3">
      <PageBreadcrumb items={[{ label: "Checkout", icon: CreditCard }]} />
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="font-medium text-lg tracking-normal">Complete your payment</CardTitle>
          <CardDescription>Your order is saved for 24 hours.</CardDescription>
        </CardHeader>
        <CardContent>
          {status === "opening" && <p className="mb-2 text-sm text-muted-foreground">Loading secure checkout...</p>}
          <div className={FRAME_CLASS} />
        </CardContent>
      </Card>
    </div>
  )
}
