"use client"

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Attachment, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle, AttachmentTrigger } from "@/components/ui/attachment"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { startProgress, stopProgress } from "@/lib/progress"
import { createClient } from "@/lib/supabase/client"
import { Textarea } from "@/components/ui/textarea"
import { Database } from "@/lib/supabase/database"
import { CopyButton } from "@/components/copy-button"
import { Button } from "@/components/ui/button"
import { Image } from "@/components/image"
import { Input } from "@/components/ui/input"
import { SubmitEvent, useState } from "react"
import { useRouter } from "next/navigation"
import { refreshProducts } from "@/lib/revalidate"
import { ImageIcon } from "lucide-react"
import { MIN_PRICE_CENTS } from "@/lib/format"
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

const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)

export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter()
  const [name, setName] = useState(product?.name ?? "")
  const [slug, setSlug] = useState(product?.slug ?? "")
  const [slugEdited, setSlugEdited] = useState(false)
  const [description, setDescription] = useState(product?.description ?? "")
  const [price, setPrice] = useState(product ? (product.price / 100).toFixed(2) : "")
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
    startProgress()

    try {
      const cents = Math.round(Number(price) * 100)
      if (!price.trim() || !Number.isFinite(cents) || cents < MIN_PRICE_CENTS) throw new Error("Price must be at least $0.70")

      const id = product?.id ?? crypto.randomUUID()
      const path = `${id}.webp`
      const fields = { name: name.trim(), description: description.trim() || null, price: cents }
      const blob = file ? await toWebp(file) : null

      if (product) {
        // The slug is never sent on update: it can only be set when the product is created.
        // Update the DB row before overwriting storage so a failed update never clobbers the saved image.
        const { data, error } = await supabase
          .from("products")
          .update(blob ? { ...fields, image: path } : fields)
          .eq("id", id)
          .select("id")
        if (error) throw error
        if (!data.length) throw new Error("Product not found or not allowed")
        if (blob) {
          const { error: uploadError } = await supabase.storage.from("products").upload(path, blob, { upsert: true, contentType: "image/webp" })
          if (uploadError) {
            if (product.image !== path) {
              await supabase.from("products").update({ image: product.image }).eq("id", id)
            }
            throw uploadError
          }
        }
        toast.success("Product saved")
      } else {
        // New products start as drafts (database default); activate them from the products list
        const { error } = await supabase.from("products").insert({ id, slug: slug.trim(), ...fields, image: blob ? path : null })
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

      await refreshProducts().catch(() => toast.error("Saved, but the shop may take a minute to update"))
      router.push("/admin/products")
      router.refresh()
    } catch (error: unknown) {
      const code = typeof error === "object" && error && "code" in error ? error.code : null
      toast.error(code === "23505" ? "That slug is already in use" : messageOf(error))
      stopProgress()
      setIsLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!product) return
    const supabase = createClient()
    setIsLoading(true)
    startProgress()

    try {
      const { data, error } = await supabase.from("products").delete().eq("id", product.id).select("id")
      if (error) throw error
      if (!data.length) throw new Error("Product not found or not allowed")

      if (product.image) {
        const { error: removeError } = await supabase.storage.from("products").remove([product.image])
        if (removeError) toast.error(`Image couldn't be removed: ${removeError.message}`)
      }
      toast.success("Product deleted")
      await refreshProducts().catch(() => toast.error("Saved, but the shop may take a minute to update"))
      router.push("/admin/products")
      router.refresh()
    } catch (error: unknown) {
      toast.error(messageOf(error))
      stopProgress()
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
                  if (!product && !slugEdited) setSlug(slugify(e.target.value))
                }}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="slug">Slug</FieldLabel>
              <div className="flex items-center gap-2">
                <Input
                  id="slug"
                  required
                  readOnly={!!product}
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  title="Lowercase letters, numbers and single dashes"
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value)
                    setSlugEdited(true)
                  }}
                />
                {slug.trim() && <CopyButton value={slug.trim()} label="slug" variant="outline" size="icon" className="shrink-0" />}
              </div>
              <FieldDescription className="flex items-center gap-1">
                <span className="min-w-0 truncate">Public link: /product/{slug || "your-slug"}</span>
                {slug.trim() && <CopyButton value={`/product/${slug.trim()}`} label="product link" asUrl variant="ghost" size="icon-xs" className="shrink-0" />}
              </FieldDescription>
              <FieldDescription className="text-destructive">{product ? "The slug can't be changed." : "Warning: the slug can't be changed after the product is created."}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="description">Description</FieldLabel>
              <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="price">Price (USD)</FieldLabel>
              <Input id="price" type="number" inputMode="decimal" step="0.01" min="0.70" required value={price} onChange={(e) => setPrice(e.target.value)} />
              <FieldDescription>In dollars, e.g. 9.99. Minimum $0.70 (Paddle limit). Stored in cents.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel htmlFor="image">Image</FieldLabel>
              <Attachment state={shownImage ? "done" : "idle"} orientation="vertical">
                <AttachmentMedia variant={shownImage ? "image" : "icon"}>{shownImage ? <Image src={shownImage} alt={name || "Product image"} sizes="384px" /> : <ImageIcon />}</AttachmentMedia>
                <AttachmentContent>
                  <AttachmentTitle>{file ? file.name : shownImage ? "Current image" : "No image"}</AttachmentTitle>
                  <AttachmentDescription>{file ? formatSize(file.size) : shownImage ? "Saved" : "Empty"}</AttachmentDescription>
                </AttachmentContent>
                <input id="image" type="file" accept="image/*" className="sr-only" onChange={(e) => handleFile(e.target.files?.[0] ?? null)} />
                <AttachmentTrigger render={<label htmlFor="image" className="cursor-pointer" />} />
              </Attachment>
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
