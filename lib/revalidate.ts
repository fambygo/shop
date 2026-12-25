"use server"

import { createClient } from "./supabase/server"
import { updateTag } from "next/cache"

// Call after an admin changes products, so the shop shows the change at once
export async function refreshProducts() {
  const supabase = await createClient()
  if ((await supabase.rpc("is_admin")).data === true) updateTag("products")
}
