"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { startProgress, stopProgress } from "@/lib/progress"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { KeyRound, LogIn } from "lucide-react"
import { Input } from "@/components/ui/input"
import { SubmitEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import Link from "next/link"

export default function Page() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleForgot = async (event: SubmitEvent) => {
    event.preventDefault()
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    const supabase = createClient()
    setIsLoading(true)
    startProgress()

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email)
      if (error) throw error
      toast.success(`Reset code sent to ${email}`)
      router.push(`/auth/verify?email=${encodeURIComponent(email)}&type=recovery`)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "An error occurred")
      stopProgress()
      setIsLoading(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <PageBreadcrumb
        items={[
          { label: "Sign in", href: "/auth/sign-in", icon: LogIn },
          { label: "Forgot password", icon: KeyRound }
        ]}
      />
      <Card className="w-full">
      <CardHeader>
        <CardTitle className="font-medium text-lg tracking-normal">Reset your password</CardTitle>
        <CardDescription>Type in your email and we&apos;ll send you a otp to reset your password</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleForgot}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input id="email" type="email" placeholder="m@example.com" autoComplete="email" enterKeyHint="send" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <FieldGroup>
              <Field>
                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? "Sending..." : "Send reset email"}
                </Button>
                <FieldDescription className="text-center">
                  Remembered password?&nbsp;
                  <Link href="/auth/sign-in" className="underline">
                    Sign in
                  </Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
    </div>
  )
}
