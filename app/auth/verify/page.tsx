"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { OTPInput, REGEXP_ONLY_DIGITS } from "input-otp"
import { startProgress, stopProgress } from "@/lib/progress"
import { createClient } from "@/lib/supabase/client"
import { redirect, useSearchParams } from "next/navigation"
import { Slot } from "@/components/ui/otp-slot"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { ShieldCheck } from "lucide-react"
import { toast } from "sonner"

export default function Page() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const email = searchParams.get("email")?.replaceAll(" ", "+")
  const type = searchParams.get("type")
  const [code, setCode] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [cooldown, setCooldown] = useState(0)
  const otpRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  const emailOtpTypes = ["email", "email_change", "invite", "recovery"] as const
  const isAllowedEmailOtpType = (value: string | null): value is (typeof emailOtpTypes)[number] => value !== null && (emailOtpTypes as readonly string[]).includes(value)
  if (!email || !isAllowedEmailOtpType(type)) redirect("/auth/sign-in")

  let desc = null
  if (type == "email") desc = "verify your email"
  if (type == "email_change") desc = "change your email"
  if (type == "invite") desc = "complete your invitation"
  if (type == "recovery") desc = "recover your account"

  const handleVerify = async (token: string) => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    const supabase = createClient()
    setIsLoading(true)
    startProgress()

    try {
      const { error } = await supabase.auth.verifyOtp({ email, token, type })
      if (error) throw error
      toast.success(type == "recovery" ? "Code verified" : type == "invite" ? "Invitation accepted, thanks for being with us" : type == "email_change" ? "Email changed successfully" : "Email verified successfully")
      router.push(type == "recovery" || type == "invite" ? "/auth/update-password" : "/")
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "An error occurred")
      stopProgress()
      setCode("")
      setIsLoading(false)
      setTimeout(() => otpRef.current?.focus(), 0)
    }
  }

  const handleResend = async () => {
    const supabase = createClient()
    setCooldown(60)
    startProgress()

    try {
      const { error } =
        type == "recovery"
          ? await supabase.auth.resetPasswordForEmail(email)
          : await supabase.auth.resend({ type: type == "email" ? "signup" : "email_change", email })
      if (error) throw error
      toast.success("A new code has been sent")
    } catch (error: unknown) {
      setCooldown(0)
      toast.error(error instanceof Error ? error.message : "An error occurred")
    } finally {
      stopProgress()
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <PageBreadcrumb items={[{ label: "Verify", icon: ShieldCheck }]} />
      <Card className="w-full">
      <CardHeader>
        <CardTitle className="font-medium text-lg tracking-normal">Verify one time passcode</CardTitle>
        <CardDescription>
          We&apos;ve sent an otp to <span className="underline">{email}</span>. Use it to {desc}.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2.5">
        <OTPInput
          ref={otpRef}
          value={code}
          onChange={setCode}
          maxLength={7}
          disabled={isLoading}
          onComplete={handleVerify}
          pattern={REGEXP_ONLY_DIGITS}
          pasteTransformer={(pasted) => pasted.replace(/[^0-9]/g, "")}
          containerClassName="group flex items-center justify-center has-[:disabled]:opacity-40"
          render={({ slots }) => (
            <div className="flex">
              {slots.map((slot, idx) => (
                <Slot key={idx} {...slot} />
              ))}
            </div>
          )}
        />
        {type != "invite" && (
          <div>
            <p className="inline-block text-muted-foreground">Didn&apos;t receive an email?&nbsp;</p>
            <button type="button" className="cursor-pointer hover:underline disabled:opacity-50 disabled:no-underline" disabled={cooldown > 0} onClick={handleResend}>
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend"}
            </button>
          </div>
        )}
      </CardContent>
    </Card>
    </div>
  )
}
