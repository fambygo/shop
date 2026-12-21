import { PageBreadcrumb } from "@/components/page-breadcrumb"
import { Plus, Shield, ShoppingBag } from "lucide-react"
import { ProductForm } from "../product-form"

export default function NewProductPage() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <PageBreadcrumb
        items={[
          { label: "Admin", href: "/admin", icon: Shield },
          { label: "Products", href: "/admin/products", icon: ShoppingBag },
          { label: "New product", icon: Plus }
        ]}
      />
      <ProductForm />
    </div>
  )
}
