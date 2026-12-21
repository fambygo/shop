import { Inter, Space_Grotesk, Space_Mono, Syne } from "next/font/google"
import { Toaster } from "@/components/ui/sonner"
import { TopProgress } from "@/components/top-progress"
import { Header } from "@/components/header"
import { ThemeProvider } from "next-themes"
import { type Metadata } from "next"
import { cn } from "@/lib/utils"
import "./globals.css"

const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-heading" })
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans" })
const spaceMono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-mono" })
const syne = Syne({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-display" })

export const metadata: Metadata = { title: "Fambygo Shop" }
export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={cn("font-sans", inter.variable, spaceGrotesk.variable, spaceMono.variable, syne.variable)}>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <TopProgress />
          <Header />
          <main className="p-4">{children}</main>
          <Toaster position="top-center" swipeDirections={["left", "right", "top"]} />
        </ThemeProvider>
      </body>
    </html>
  )
}
