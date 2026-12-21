import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Refund Policy | Fambygo Shop"
}

export default function RefundPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <Link href="/" className="w-fit text-xs font-semibold text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
        &larr; Back to shop
      </Link>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Refund Policy</CardTitle>
          <CardDescription>Last updated: December 21, 2026</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 text-sm leading-relaxed">
          <p className="border-2 border-border bg-[var(--nb-yellow)] px-3 py-2 text-xs font-semibold text-black">
            Placeholder draft — replace the bracketed details below before submitting for live payment review.
          </p>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">1. Refund window</h2>
            <p className="text-muted-foreground">
              You may request a refund within <span className="font-semibold text-foreground">[Refund Window, e.g. 14 days]</span> of purchase,
              subject to the eligibility terms below.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">2. Eligible cases</h2>
            <p className="text-muted-foreground">
              [Describe eligible cases, e.g. undelivered order, wrong item delivered, or invalid credentials reported promptly.]
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">3. Non-refundable cases</h2>
            <p className="text-muted-foreground">
              [Describe non-refundable cases, e.g. digital items that were delivered and work as described, or issues caused outside our control.]
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">4. How to request a refund</h2>
            <p className="text-muted-foreground">
              Email <span className="font-semibold text-foreground">[Support Email]</span> with your Order ID, the email address on your
              account, and a brief description of the issue. We aim to respond within{" "}
              <span className="font-semibold text-foreground">[Response Time, e.g. 24–48 hours]</span>.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">5. Processing</h2>
            <p className="text-muted-foreground">
              Approved refunds are issued through Paddle to your original payment method. Timing depends on your bank or card provider.
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  )
}
