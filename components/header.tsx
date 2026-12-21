import { createClient } from "@/lib/supabase/server"
import { HeaderButton } from "./header-button"
import { ThemeToggler } from "./theme-toggler"
import Link from "next/link"

export async function Header() {
  const supabase = await createClient()
  const {
    data: { user }
  } = await supabase.auth.getUser()
  const isAdmin = user ? (await supabase.rpc("is_admin")).data === true : false

  return (
    <header className="flex items-center justify-between sticky top-0 bg-background border-b-2 select-none p-2.5">
      <div className="flex items-center gap-2.5">
        <ThemeToggler />
        <Link href="/">
          <h1 className="font-mono">Fambygo Shop</h1>
        </Link>
      </div>
      <HeaderButton initialUser={user} initialIsAdmin={isAdmin} />
    </header>
  )
}
