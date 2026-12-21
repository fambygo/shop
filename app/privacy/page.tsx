import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Privacy Policy | Fambygo Shop"
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <Link href="/" className="w-fit text-xs font-semibold text-muted-foreground underline-offset-2 hover:text-foreground hover:underline">
        &larr; Back to shop
      </Link>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Privacy Policy</CardTitle>
          <CardDescription>Last updated: December 21, 2026</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 text-sm leading-relaxed">
          <p className="border-2 border-border bg-[var(--nb-yellow)] px-3 py-2 text-xs font-semibold text-black">
            Placeholder draft — replace the bracketed details below before submitting for live payment review.
          </p>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">1. Who we are</h2>
            <p className="text-muted-foreground">
              Fambygo Shop (<span className="font-mono text-foreground">famby.bond</span>) is operated by{" "}
              <span className="font-semibold text-foreground">[Legal Name]</span>, located in{" "}
              <span className="font-semibold text-foreground">[Country / Jurisdiction]</span>.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">2. Information we collect</h2>
            <p className="text-muted-foreground">
              When you create an account or place an order, we collect your email address and order history (purchased product, order status,
              timestamps, and delivered order details). Payment details are collected directly by our payment provider, Paddle — we do not store
              your full card number.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">3. How we use third-party services</h2>
            <p className="text-muted-foreground">
              We use Supabase for authentication and database storage, Paddle as our Merchant of Record for checkout and billing, and Cloudflare
              for hosting and static asset delivery. [List any other analytics or support tools, or state none.]
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">4. Cookies and local storage</h2>
            <p className="text-muted-foreground">
              We use essential cookies to keep you signed in and local storage to remember your theme preference (light, dark, or system).
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">5. Data retention and deletion</h2>
            <p className="text-muted-foreground">
              We keep account and order records as needed to provide the service and meet legal obligations. To request access to or deletion of
              your personal data, contact us at <span className="font-semibold text-foreground">[Support Email]</span>.
            </p>
          </section>

          <section className="flex flex-col gap-1.5">
            <h2 className="text-base">6. Contact</h2>
            <p className="text-muted-foreground">
              Questions about this policy can be sent to <span className="font-semibold text-foreground">[Support Email]</span>.
            </p>
          </section>
        </CardContent>
      </Card>
    </div>
  )
}
