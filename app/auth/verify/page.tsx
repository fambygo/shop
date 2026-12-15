"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { OTPInput, REGEXP_ONLY_DIGITS } from "input-otp"
import { createClient } from "@/lib/supabase/client"
import { useSearchParams } from "next/navigation"
import { Slot } from "@/components/ui/otp-slot"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

export default function Page() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const email = searchParams.get("email")
  const type = searchParams.get("type")

  const emailOtpTypes = ["email", "email_change", "invite", "recovery"] as const
  const isAllowedEmailOtpType = (value: string | null): value is (typeof emailOtpTypes)[number] => value !== null && (emailOtpTypes as readonly string[]).includes(value)
  if (!email || !isAllowedEmailOtpType(type)) throw new Error("")

  const [isLoading, setIsLoading] = useState(false)
  let desc = null
  if (type == "email") desc = "verify your email"
  if (type == "email_change") desc = "change your email"
  if (type == "invite") desc = "complete your invitation"
  if (type == "recovery") desc = "recover your account"

  const handleVerify = async (token: string) => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    const supabase = createClient()
    setIsLoading(true)

    try {
      const { error } = await supabase.auth.verifyOtp({ email, token, type })
      if (error) throw error
      router.push(type == "recovery" ? `/auth/update-password?email=${email}` : "/")
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "An error occurred")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-sm mx-auto">
      <CardHeader>
        <CardTitle className="font-medium text-lg tracking-normal">Verify one time passcode</CardTitle>
        <CardDescription>
          We&apos;ve sent an otp to <span className="underline">{email}</span>. Use it to {desc}.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2.5">
        <OTPInput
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
        <div>
          <p className="inline-block text-muted-foreground">Didn&apos;t receive an email?&nbsp;</p>
          <span className="cursor-pointer hover:underline">Resend</span>
        </div>
      </CardContent>
    </Card>
  )
}
