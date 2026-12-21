"use client"

import { type ComponentProps, type MouseEvent, useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Check, Copy } from "lucide-react"
import { toast } from "sonner"

type CopyButtonProps = Omit<ComponentProps<typeof Button>, "value" | "onClick"> & {
  value: string
  label?: string
  /** Resolve `value` against `window.location.origin` when copying (useful in Server Components). */
  asUrl?: boolean
}

export function CopyButton({ value, label = "text", asUrl = false, variant = "outline", size, children, type = "button", ...props }: CopyButtonProps) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  const copy = async (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()

    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable")
      const text = asUrl ? new URL(value, window.location.origin).toString() : value
      await navigator.clipboard.writeText(text)
      setCopied(true)
      toast.success(`Copied ${label}`)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1500)
    } catch {
      toast.error(`Couldn't copy ${label}`)
    }
  }

  return (
    <Button type={type} variant={variant} size={size ?? (children ? "sm" : "icon-xs")} aria-label={`Copy ${label}`} onClick={copy} {...props}>
      {copied ? <Check /> : <Copy />}
      {children}
    </Button>
  )
}
