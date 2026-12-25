import { Skeleton } from "@/components/ui/skeleton"

export default function Loading() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3">
      <Skeleton className="h-5 w-40" />
      <Skeleton className="aspect-square w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  )
}
