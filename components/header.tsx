import { createClient } from "@/lib/supabase/server"
import { HeaderButton } from "./header-button"
import { ThemeToggler } from "./theme-toggler"
import { Suspense } from "react"

async function HeaderAuth() {
  const supabase = await createClient()
  const {
    data: { user }
  } = await supabase.auth.getUser()
  const isAdmin = user ? (await supabase.rpc("is_admin")).data === true : false

  return <HeaderButton initialUser={user} initialIsAdmin={isAdmin} />
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 flex items-center justify-between border-b-2 bg-background p-2.5 select-none">
      <div className="flex items-center gap-2.5">
        <ThemeToggler />
        <h1 className="font-mono">Fambygo</h1>
      </div>
      <Suspense fallback={<div className="size-9" />}>
        <HeaderAuth />
      </Suspense>
    </header>
  )
}
