"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { paddleEnv, paddleToken } from "@/lib/creds"
import { useEffect, useState, type ReactNode } from "react"
import { useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import Link from "next/link"

type PaddleEvent = { name?: string }
type PaddleJs = {
  Environment: { set: (environment: "sandbox" | "production") => void }
  Initialize: (options: { token: string; eventCallback?: (event: PaddleEvent) => void }) => void
  Checkout: { open: (options: { transactionId: string }) => void }
}

declare global {
  interface Window {
    Paddle?: PaddleJs
  }
}

const SCRIPT_SRC = "https://cdn.paddle.com/paddle/v2/paddle.js"

// Paddle.js is initialised once per page load; these outlive the component so a revisit doesn't initialise it twice
let initialized = false
let openedFor: string | null = null
let onEvent: ((event: PaddleEvent) => void) | null = null

type Status = "opening" | "closed" | "paid" | "error"

function Message({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return (
    <Card className="w-full max-w-sm mx-auto">
      <CardHeader>
        <CardTitle className="font-medium text-lg tracking-normal">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      {children && <CardContent className="flex flex-col gap-2.5">{children}</CardContent>}
    </Card>
  )
}

export default function Page() {
  const transactionId = useSearchParams().get("_ptxn")
  const [status, setStatus] = useState<Status>("opening")

  useEffect(() => {
    if (!transactionId) return
    let cancelled = false

    onEvent = (event) => {
      if (event.name === "checkout.completed") setStatus("paid")
      // closing the window after paying must not undo "paid"
      else if (event.name === "checkout.closed") setStatus((current) => (current === "paid" ? current : "closed"))
    }

    const start = () => {
      if (cancelled) return
      const paddle = window.Paddle
      if (!paddle || !paddleToken) {
        setStatus("error")
        return
      }
      if (openedFor === transactionId) return
      openedFor = transactionId

      if (initialized) {
        paddle.Checkout.open({ transactionId })
        return
      }
      initialized = true
      if (paddleEnv === "sandbox") paddle.Environment.set("sandbox")
      // With ?_ptxn= in the URL, Paddle.js opens the checkout for that transaction by itself
      paddle.Initialize({ token: paddleToken, eventCallback: (event) => onEvent?.(event) })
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
  }, [transactionId])

  const shop = (
    <Button variant="outline" nativeButton={false} render={<Link href="/" />}>
      Continue shopping
    </Button>
  )

  if (!transactionId) return <Message title="Nothing to pay" description="This payment link is missing its order.">{shop}</Message>

  if (status === "paid") return <Message title="Payment received" description="Thank you! Your order is being prepared.">{shop}</Message>

  if (status === "closed") {
    return (
      <Message title="Checkout closed" description="Your order is saved. You can finish paying within 24 hours.">
        <Button onClick={() => window.location.reload()}>Pay now</Button>
        {shop}
      </Message>
    )
  }

  if (status === "error") {
    return (
      <Message title="Couldn't open checkout" description="Reload the page to try again.">
        <Button onClick={() => window.location.reload()}>Reload</Button>
        {shop}
      </Message>
    )
  }

  return <Message title="Opening checkout..." description="A secure payment window will open. If nothing appears, reload this page." />
}
