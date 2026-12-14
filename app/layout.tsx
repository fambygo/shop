import { ThemeToggler } from "@/components/theme-toggler"
import { Inter, Space_Grotesk, Space_Mono, Syne } from "next/font/google"
import { Toaster } from "@/components/ui/sonner"
import { ThemeProvider } from "next-themes"
import { type Metadata } from "next"
import { cn } from "@/lib/utils"
import "./globals.css"
import { Separator } from "@/components/ui/separator"

const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-heading" })
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans" })
const spaceMono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-mono" })
const syne = Syne({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-display" })

export const metadata: Metadata = {
  title: "Famby Shop"
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={cn("font-sans", inter.variable, spaceGrotesk.variable, spaceMono.variable, syne.variable)}>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <header className="p-2.5">
            <ThemeToggler />
          </header>
          <Separator />
          <main className="p-2.5">{children}</main>
          <Toaster swipeDirections={["bottom", "left", "right"]} />
        </ThemeProvider>
      </body>
    </html>
  )
}
