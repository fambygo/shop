import { Inter, Space_Grotesk, Space_Mono, Syne } from "next/font/google"
import { SpeedInsights } from "@vercel/speed-insights/next"
import { TopProgress } from "@/components/top-progress"
import { Analytics } from "@vercel/analytics/next"
import { Toaster } from "@/components/ui/sonner"
import { Header } from "@/components/header"
import { ThemeProvider } from "next-themes"
import { type Metadata } from "next"
import { Suspense } from "react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import "./globals.css"

const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-heading" })
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans" })
const spaceMono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-mono" })
const syne = Syne({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-display" })

export const metadata: Metadata = { title: "Fambygo" }
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={cn("font-sans", inter.variable, spaceGrotesk.variable, spaceMono.variable, syne.variable)}>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <Suspense fallback={null}>
            <TopProgress />
          </Suspense>
          <div className="flex min-h-dvh flex-col">
            <Header />
            <main className="flex-1 p-4">{children}</main>
          </div>
          <footer className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t-2 border-border p-4 text-xs font-semibold text-muted-foreground">
            <Link href="/privacy" className="underline-offset-2 hover:text-foreground hover:underline">
              Privacy
            </Link>
            <Link href="/terms" className="underline-offset-2 hover:text-foreground hover:underline">
              Terms
            </Link>
            <Link href="/refund" className="underline-offset-2 hover:text-foreground hover:underline">
              Refund
            </Link>
          </footer>
          <Toaster position="top-center" swipeDirections={["left", "right", "top"]} />
          <SpeedInsights />
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  )
}
