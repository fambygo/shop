"use client"

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { createClient } from "@/lib/supabase/client"
import { Textarea } from "@/components/ui/textarea"
import { Database } from "@/lib/supabase/database"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SubmitEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { messageOf } from "@/lib/error"
import { toWebp } from "@/lib/image"
import { toast } from "sonner"

type Product = Database["public"]["Tables"]["products"]["Row"]

const slugify = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter()
  const [name, setName] = useState(product?.name ?? "")
  const [slug, setSlug] = useState(product?.slug ?? "")
  const [slugEdited, setSlugEdited] = useState(!!product)
  const [description, setDescription] = useState(product?.description ?? "")
  const [price, setPrice] = useState(product ? (product.price / 100).toFixed(2) : "")
  const [currency, setCurrency] = useState(product?.currency ?? "bdt")
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const currentImage = product?.image ? `${createClient().storage.from("products").getPublicUrl(product.image).data.publicUrl}?${new Date(product.updated_at).getTime()}` : null
  const shownImage = preview ?? currentImage

  const handleFile = (next: File | null) => {
    if (preview) URL.revokeObjectURL(preview)
    setFile(next)
    setPreview(next ? URL.createObjectURL(next) : null)
  }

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
      const fields = { slug: slug.trim(), name: name.trim(), description: description.trim() || null, price: cents, currency: currency.trim().toLowerCase() }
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
        // New products start as drafts (database default); activate them from the products list
        const { error } = await supabase.from("products").insert({ id, ...fields, image: blob ? path : null })
        if (error) throw error
        if (blob) {
          const { error: uploadError } = await supabase.storage.from("products").upload(path, blob, { upsert: true, contentType: "image/webp" })
          if (uploadError) {
            await supabase.from("products").delete().eq("id", id)
            throw uploadError
          }
        }
        toast.success("Product created as a draft")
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
        <CardDescription>{product ? "Switch it between active and draft from the products list" : "New products start as drafts. Activate them from the products list."}</CardDescription>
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
              <FieldDescription>Used in the public link: /product/{slug || "your-slug"}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="description">Description</FieldLabel>
              <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="price">Price</FieldLabel>
              <Input id="price" type="number" inputMode="decimal" step="0.01" min="0" required value={price} onChange={(e) => setPrice(e.target.value)} />
              <FieldDescription>In whole units, e.g. 9.99. Stored in cents.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="currency">Currency</FieldLabel>
              <Input id="currency" required maxLength={3} pattern="[a-zA-Z]{3}" title="3-letter code, e.g. bdt" value={currency} onChange={(e) => setCurrency(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="image">Image</FieldLabel>
              <label
                htmlFor="image"
                className="flex aspect-square w-32 cursor-pointer items-center justify-center overflow-hidden rounded-2xl border-3 border-border bg-input text-sm text-muted-foreground shadow-xs has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-3 has-[input:focus-visible]:outline-ring"
              >
                {shownImage ? <img src={shownImage} alt={name || "Product image"} className="size-full object-cover" /> : <span>Choose image</span>}
                <input id="image" type="file" accept="image/*" className="sr-only" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
              </label>
              <FieldDescription>Tap to {shownImage ? "replace" : "choose"}. Converted to WebP automatically.</FieldDescription>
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
