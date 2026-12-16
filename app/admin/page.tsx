import { Button } from "@/components/ui/button"
import Link from "next/link"

export default function AdminPage() {
  return (
    <div className="w-full max-w-sm flex flex-col mx-auto gap-2.5">
      <div>
        <h1 className="text-xl">Admin</h1>
        <p className="text-sm text-muted-foreground">Only admins can see this page.</p>
      </div>
      <Button nativeButton={false} render={<Link href="/admin/products" />}>
        Manage products
      </Button>
    </div>
  )
}
