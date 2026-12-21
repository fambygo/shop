"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { redirect, useSearchParams } from "next/navigation"
import { MailCheck, UserPlus } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default function Page() {
  const searchParams = useSearchParams()
  const email = searchParams.get("email")
  if (!email) redirect("/auth/sign-in")

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <PageBreadcrumb
        items={[
          { label: "Sign up", href: "/auth/sign-up", icon: UserPlus },
          { label: "Check email", icon: MailCheck }
        ]}
      />
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="font-medium text-lg tracking-normal">Thank you for signing up!</CardTitle>
          <CardDescription>Check your email to confirm</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2.5">
          <p className="text-sm text-muted-foreground">
            You&apos;ve successfully signed up. Check your <span className="font-bold">inbox</span> and <span className="font-bold">spam</span> folder of <span className="underline">{email}</span> to verify your account before signing in.
          </p>
          <Button nativeButton={false} render={<Link href={`/auth/verify?email=${encodeURIComponent(email)}&type=email`} />}>
            Verify
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
