import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { FileText } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Terms & Conditions | Fambygo"
}

export default function TermsPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <PageBreadcrumb items={[{ label: "Terms", icon: FileText }]} />
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Terms &amp; Conditions</CardTitle>
          <CardDescription>Last updated: December 25, 2026</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 text-sm leading-relaxed">
          <p className="border-2 border-border bg-[var(--nb-yellow)] px-3 py-2 text-xs font-semibold text-black">
            Placeholder draft — replace the bracketed details below before submitting for live payment review.
          </p>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">1. Overview</h2>
            <p className="text-muted-foreground">
              These Terms &amp; Conditions govern your use of Fambygo (<span className="font-mono text-foreground">famby.bond</span>),
              operated by <span className="font-semibold text-foreground">[Legal Name]</span>. By creating an account or placing an order, you
              agree to these terms.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">2. Products and delivery</h2>
            <p className="text-muted-foreground">
              We sell <span className="font-semibold text-foreground">[Product Description]</span> as one-time purchases. Each order covers a
              single item. After payment is confirmed, your order is delivered to your{" "}
              <span className="font-mono text-foreground">/account/orders</span> page within{" "}
              <span className="font-semibold text-foreground">[Delivery Timeframe]</span>.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">3. Payments</h2>
            <p className="text-muted-foreground">
              Our order process is conducted by our online reseller Paddle.com. Paddle.com is the Merchant of Record for all orders, handling
              billing, taxes, and payment processing.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">4. Accounts and acceptable use</h2>
            <p className="text-muted-foreground">
              You are responsible for keeping your account email and delivered credentials secure. Do not misuse the site, attempt unauthorized
              access, or violate applicable laws.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">
              5. Refunds
            </h2>
            <p className="text-muted-foreground">
              Refund eligibility is described in our{" "}
              <Link href="/refund" className="font-semibold text-foreground underline underline-offset-2">
                Refund Policy
              </Link>
              .
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">6. Contact</h2>
            <p className="text-muted-foreground">
              For questions about these terms, email <span className="font-semibold text-foreground">hello@famby.bond</span>. Governed by the laws
              of <span className="font-semibold text-foreground">[Country / Jurisdiction]</span>.
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  )
}
