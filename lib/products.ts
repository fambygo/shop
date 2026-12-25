import { createServerClient } from "@supabase/ssr"
import { cacheLife, cacheTag } from "next/cache"
import { Database } from "./supabase/database"

// Public product data, shared by all visitors. No cookies, so it can be cached.
function publicClient() {
  return createServerClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: { getAll: () => [], setAll: () => {} }
  })
}

const imageUrl = (supabase: ReturnType<typeof publicClient>, image: string | null, updatedAt: string) =>
  image ? `${supabase.storage.from("products").getPublicUrl(image).data.publicUrl}?${new Date(updatedAt).getTime()}` : null

export async function getProducts() {
  "use cache"
  cacheTag("products")
  cacheLife("minutes")

  const supabase = publicClient()
  const { data, error } = await supabase
    .from("products")
    .select("id, slug, name, description, price, image, updated_at, created_at")
    .eq("active", true)
    .order("created_at", { ascending: false })
  // Throwing keeps a failed request out of the cache
  if (error) throw new Error(error.message)

  return data.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    price: p.price,
    src: imageUrl(supabase, p.image, p.updated_at),
    createdAt: p.created_at
  }))
}

export async function getProduct(slug: string) {
  "use cache"
  cacheTag("products")
  cacheLife("minutes")

  const supabase = publicClient()
  // Drafts are excluded for everyone
  const { data, error } = await supabase.from("products").select("id, name, description, price, image, updated_at").eq("slug", slug).eq("active", true).maybeSingle()
  if (error) throw new Error(error.message)

  return data && { id: data.id, name: data.name, description: data.description, price: data.price, src: imageUrl(supabase, data.image, data.updated_at) }
}
