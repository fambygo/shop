import { ThemeToggler } from "@/components/theme-toggler"
import { Outfit, Roboto_Slab } from "next/font/google"
import { Toaster } from "@/components/ui/sonner"
import { ThemeProvider } from "next-themes"
import { type Metadata } from "next"
import { cn } from "@/lib/utils"
import "./globals.css"

const robotoSlabHeading = Roboto_Slab({ subsets: ["latin"], variable: "--font-heading" })
const outfit = Outfit({ subsets: ["latin"], variable: "--font-sans" })

export const metadata: Metadata = {
  title: "Famby Shop"
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={cn("font-sans", outfit.variable, robotoSlabHeading.variable)}>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <header>
            <ThemeToggler />
          </header>
          <main>{children}</main>
          <Toaster swipeDirections={["bottom", "left", "right"]} />
        </ThemeProvider>
      </body>
    </html>
  )
}
