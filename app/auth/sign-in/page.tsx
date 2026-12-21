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
import { LogIn } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"

export default function Page() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const handleLogin = async (event: SubmitEvent) => {
    event.preventDefault()
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    const supabase = createClient()
    setIsLoading(true)
    startProgress()

    try {
      const { data:{user}, error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      toast.success(`Signed in as ${user?.email}`)
      router.push("/")
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "An error occurred")
      stopProgress()
      setIsLoading(false)
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <PageBreadcrumb items={[{ label: "Sign in", icon: LogIn }]} />
      <Card className="w-full">
      <CardHeader>
        <CardTitle className="font-medium text-lg tracking-normal">Sign in</CardTitle>
        <CardDescription>Enter your email below to sign in to your account</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleLogin}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="email">Email</FieldLabel>
              <Input id="email" type="email" placeholder="m@example.com" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </Field>
            <Field>
              <div className="flex justify-between items-center">
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Link href="/auth/forgot" className="underline inline-block">
                  Forgot password?
                </Link>
              </div>
              <Input id="password" type="password" autoComplete="current-password" enterKeyHint="send" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            <FieldGroup>
              <Field>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? "Signing in..." : "Sign in"}
                </Button>
                <FieldDescription className="text-center">
                  Don&apos;t have an account?&nbsp;
                  <Link href="/auth/sign-up" className="underline">
                    Sign up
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
