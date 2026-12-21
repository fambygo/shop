import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from "@/components/ui/breadcrumb"
import { Home, type LucideIcon } from "lucide-react"
import { Fragment } from "react"
import Link from "next/link"

export type Crumb = {
  label: string
  href?: string
  icon?: LucideIcon
}

export function PageBreadcrumb({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <Breadcrumb className={className}>
      <BreadcrumbList className="gap-1.5 text-xs font-medium sm:gap-2">
        <BreadcrumbItem>
          <BreadcrumbLink render={<Link href="/" />} className="inline-flex items-center gap-1">
            <Home className="size-3.5 shrink-0" />
            <span>Shop</span>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {items.map((item, index) => {
          const Icon = item.icon
          const isLast = index === items.length - 1
          return (
            <Fragment key={`${item.label}-${index}`}>
              <BreadcrumbSeparator />
              <BreadcrumbItem className="min-w-0">
                {isLast || !item.href ? (
                  <BreadcrumbPage className="inline-flex min-w-0 items-center gap-1 font-semibold">
                    {Icon && <Icon className="size-3.5 shrink-0" />}
                    <span className="truncate">{item.label}</span>
                  </BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link href={item.href} />} className="inline-flex min-w-0 items-center gap-1">
                    {Icon && <Icon className="size-3.5 shrink-0" />}
                    <span className="truncate">{item.label}</span>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
