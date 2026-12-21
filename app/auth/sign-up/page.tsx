"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { startProgress, stopProgress } from "@/lib/progress"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SubmitEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { UserPlus } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"

export default function Page() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [rePass, setRePass] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleSignUp = async (event: SubmitEvent) => {
    event.preventDefault()
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()

    if (password !== rePass) {
      toast.error("Passwords do not match")
      return
    }

    const supabase = createClient()
    setIsLoading(true)
    startProgress()

    try {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) throw error
      toast.success(`Verification code sent to ${email}`)
      router.push(`/auth/success?email=${encodeURIComponent(email)}`)
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "An error occurred")
      stopProgress()
      setIsLoading(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <PageBreadcrumb items={[{ label: "Sign up", icon: UserPlus }]} />
      <Card className="w-full">
      <CardHeader>
        <CardTitle className="font-medium text-lg tracking-normal">Sign up</CardTitle>
        <CardDescription>Create a new account</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSignUp}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input id="email" type="email" placeholder="m@example.com" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Input id="password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="re-pass">Confirm Password</FieldLabel>
              <Input id="re-pass" type="password" autoComplete="new-password" enterKeyHint="send" required value={rePass} onChange={(e) => setRePass(e.target.value)} />
            </Field>
            <FieldGroup>
              <Field>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? "Creating an account..." : "Sign up"}
                </Button>
                <FieldDescription className="text-center">
                  Already have an account?&nbsp;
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
