import { ThemeToggler } from "@/components/theme-toggler"
import { createClient } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export async function Header() {
  const supabase = await createClient()
  const {
    data: { user }
  } = await supabase.auth.getUser()

  return (
    <header className="flex items-center justify-between sticky top-0 bg-background border-b-2 select-none p-2.5">
      <div className="flex items-center gap-2.5">
        <ThemeToggler />
        <Link href="/">
          <h1 className="font-mono">Famby Shop</h1>
        </Link>
      </div>
      {user ? <Button render={<Link href="/auth/account" />}>Account</Button> : <Button render={<Link href="/auth/login" />}>Login</Button>}
    </header>
  )
}
