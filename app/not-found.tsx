import { Button } from "@/components/ui/button"
import Link from "next/link"

export default function NotFound() {
  return (
    <div>
      <h2>404 - Page Not Found</h2>
      <p>Could not find the requested resource.</p>
      <Button nativeButton={false} render={<Link href="/" />}>
        Home
      </Button>{" "}
    </div>
  )
}
