import { createBrowserClient } from "@supabase/ssr"
import { Database } from "./database"
import { url, key } from "../creds"

export function createClient() {
  return createBrowserClient<Database>(url!, key!)
}
