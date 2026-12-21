import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { Pencil, Shield, ShoppingBag } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { ProductForm } from "../product-form"

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: product } = await supabase.from("products").select("*").eq("id", id).maybeSingle()
  if (!product) notFound()

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <PageBreadcrumb
        items={[
          { label: "Admin", href: "/admin", icon: Shield },
          { label: "Products", href: "/admin/products", icon: ShoppingBag },
          { label: product.name, icon: Pencil }
        ]}
      />
      <ProductForm product={product} />
    </div>
  )
}
