import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { Database } from "./database"
import { url, key } from "../creds"

export async function createClient() {
  const cookieStore = await cookies()
  return createServerClient<Database>(url!, key!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {}
      }
    }
  })
}
