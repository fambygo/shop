"use client"

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { createClient } from "@/lib/supabase/client"
import { Checkbox } from "@/components/ui/checkbox"
import { Database } from "@/lib/supabase/database"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SubmitEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { toWebp } from "@/lib/image"
import { toast } from "sonner"

type Product = Database["public"]["Tables"]["products"]["Row"]

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

const messageOf = (error: unknown) => {
  if (error instanceof Error) return error.message
  if (typeof error === "object" && error && "message" in error) return String(error.message)
  return "An error occurred"
}

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter()
  const [name, setName] = useState(product?.name ?? "")
  const [slug, setSlug] = useState(product?.slug ?? "")
  const [slugEdited, setSlugEdited] = useState(!!product)
  const [description, setDescription] = useState(product?.description ?? "")
  const [price, setPrice] = useState(product ? (product.price / 100).toFixed(2) : "")
  const [currency, setCurrency] = useState(product?.currency ?? "usd")
  const [active, setActive] = useState(product?.active ?? false)
  const [file, setFile] = useState<File | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const currentImage = product?.image ? `${createClient().storage.from("products").getPublicUrl(product.image).data.publicUrl}?v=${encodeURIComponent(product.updated_at)}` : null

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault()
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    const supabase = createClient()
    setIsLoading(true)

    try {
      const cents = Math.round(Number(price) * 100)
      if (!Number.isFinite(cents) || cents < 0) throw new Error("Enter a valid price")

      const id = product?.id ?? crypto.randomUUID()
      const path = `${id}.webp`
      const fields = { slug: slug.trim(), name: name.trim(), description: description.trim() || null, price: cents, currency: currency.trim().toLowerCase(), active }
      const blob = file ? await toWebp(file) : null

      if (product) {
        if (blob) {
          const { error } = await supabase.storage.from("products").upload(path, blob, { upsert: true, contentType: "image/webp" })
          if (error) throw error
        }
        const { data, error } = await supabase
          .from("products")
          .update(blob ? { ...fields, image: path } : fields)
          .eq("id", id)
          .select("id")
        if (error) throw error
        if (!data.length) throw new Error("Product not found or not allowed")
        toast.success("Product saved")
      } else {
        const { error } = await supabase.from("products").insert({ id, ...fields, image: blob ? path : null })
        if (error) throw error
        if (blob) {
          const { error: uploadError } = await supabase.storage.from("products").upload(path, blob, { upsert: true, contentType: "image/webp" })
          if (uploadError) {
            await supabase.from("products").delete().eq("id", id)
            throw uploadError
          }
        }
        toast.success("Product created")
      }

      router.push("/admin/products")
      router.refresh()
    } catch (error: unknown) {
      const code = typeof error === "object" && error && "code" in error ? error.code : null
      toast.error(code === "23505" ? "That slug is already in use" : messageOf(error))
      setIsLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!product) return
    const supabase = createClient()
    setIsLoading(true)

    try {
      const { data, error } = await supabase.from("products").delete().eq("id", product.id).select("id")
      if (error) throw error
      if (!data.length) throw new Error("Product not found or not allowed")

      if (product.image) {
        const { error: removeError } = await supabase.storage.from("products").remove([product.image])
        if (removeError) toast.error(`Image couldn't be removed: ${removeError.message}`)
      }
      toast.success("Product deleted")
      router.push("/admin/products")
      router.refresh()
    } catch (error: unknown) {
      toast.error(messageOf(error))
      setIsLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-sm mx-auto">
      <CardHeader>
        <CardTitle className="font-medium text-lg tracking-normal">{product ? "Edit product" : "New product"}</CardTitle>
        <CardDescription>{product ? "Changes are visible on the shop once it's active" : "Products start as drafts until you activate them"}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="name">Name</FieldLabel>
              <Input
                id="name"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  if (!slugEdited) setSlug(slugify(e.target.value))
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="slug">Slug</FieldLabel>
              <Input
                id="slug"
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                title="Lowercase letters, numbers and single dashes"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value)
                  setSlugEdited(true)
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="description">Description</FieldLabel>
              <textarea
                id="description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-20 w-full rounded-2xl border border-transparent bg-input/50 px-2.5 py-1.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="price">Price</FieldLabel>
              <Input id="price" type="number" inputMode="decimal" step="0.01" min="0" required value={price} onChange={(e) => setPrice(e.target.value)} />
              <FieldDescription>In whole units, e.g. 9.99. Stored in cents.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="currency">Currency</FieldLabel>
              <Input id="currency" required maxLength={3} pattern="[a-zA-Z]{3}" title="3-letter code, e.g. usd" value={currency} onChange={(e) => setCurrency(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="image">Image</FieldLabel>
              {currentImage && !file && <img src={currentImage} alt={product?.name} className="aspect-square w-24 rounded-2xl object-cover" />}
              <Input id="image" type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              <FieldDescription>Converted to WebP automatically. Choosing a new file replaces the current one.</FieldDescription>
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="active" checked={active} onCheckedChange={setActive} />
              <FieldLabel htmlFor="active">Active (visible on the shop)</FieldLabel>
            </Field>
            <Field>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Saving..." : "Save"}
              </Button>
              {product && (
                <AlertDialog>
                  <AlertDialogTrigger render={<Button type="button" variant="destructive" disabled={isLoading} data-slot="button" />}>Delete</AlertDialogTrigger>
                  <AlertDialogContent size="sm">
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete this product?</AlertDialogTitle>
                      <AlertDialogDescription>This also removes its image and can't be undone.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDelete}>Confirm</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
