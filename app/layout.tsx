import { Outfit, Roboto_Slab } from "next/font/google"
import type { Metadata } from "next"
import { cn } from "@/lib/utils"
import "./globals.css"

const outfit = Outfit({ subsets: ["latin"], variable: "--font-sans" })
const robotoSlabHeading = Roboto_Slab({
  subsets: ["latin"],
  variable: "--font-heading"
})

export const metadata: Metadata = {
  title: "Famby Shop",
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={cn("font-sans", outfit.variable, robotoSlabHeading.variable)}>
      <body>{children}</body>
    </html>
  )
}
