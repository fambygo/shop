import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Inter, Space_Grotesk, Space_Mono, Syne } from "next/font/google"
import { ThemeToggler } from "@/components/theme-toggler"
import { createClient } from "@/lib/supabase/server"
import { Toaster } from "@/components/ui/sonner"
import { Button } from "@/components/ui/button"
import { ThemeProvider } from "next-themes"
import { type Metadata } from "next"
import { cn } from "@/lib/utils"
import Link from "next/link"
import "./globals.css"

const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-heading" })
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans" })
const spaceMono = Space_Mono({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-mono" })
const syne = Syne({ subsets: ["latin"], weight: ["700", "800"], variable: "--font-display" })

export const metadata: Metadata = {
  title: "Famby Shop"
}

export default async function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient()
  const {
    data: { user }
  } = await supabase.auth.getUser()

  return (
    <html lang="en" suppressHydrationWarning className={cn("font-sans", inter.variable, spaceGrotesk.variable, spaceMono.variable, syne.variable)}>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <header className="flex items-center justify-between sticky top-0 bg-background border-b-2 select-none p-2.5">
            <div>
              <Link href="/">
                <h1 className="font-mono">Famby Shop</h1>
              </Link>
            </div>
            <div className="flex gap-2.5">
              <ThemeToggler />
              {user ? (
                <>
                  <Avatar>
                    <AvatarImage src="" />
                    <AvatarFallback>FS</AvatarFallback>
                  </Avatar>
                </>
              ) : (
                <>
                  <Button render={<Link href="/auth/login" />}>Login</Button>
                </>
              )}
            </div>
          </header>
          <main className="p-2.5">{children}</main>
          <Toaster swipeDirections={["bottom", "left", "right", "top"]} />
        </ThemeProvider>
      </body>
    </html>
  )
}
