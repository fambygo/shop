"use client"

import { type ComponentProps, useEffect, useRef, useState } from "react"
import { cn } from "cn"

// Use this instead of a raw <img>: a pulsing skeleton background shows until the image has loaded.
// It renders a bare <img> (no wrapper), so parent selectors like Card's first-child image rules keep working.
export function Image({ className, src, alt, loading = "lazy", decoding = "async", onLoad, onError, ...props }: ComponentProps<"img">) {
  const ref = useRef<HTMLImageElement>(null)
  const [loadedSrc, setLoadedSrc] = useState<typeof src>()
  const [failedSrc, setFailedSrc] = useState<typeof src>()
  const loaded = loadedSrc === src
  const failed = failedSrc === src

  // An image that finished loading before hydration never fires React's onLoad
  useEffect(() => {
    const img = ref.current
    if (img?.complete && img.naturalWidth > 0) setLoadedSrc(src)
  }, [src])

  return (
    <img
      ref={ref}
      src={src}
      alt={alt}
      loading={loading}
      decoding={decoding}
      className={cn("aspect-square w-full object-cover", !loaded && "bg-muted", !loaded && !failed && "animate-pulse", className)}
      onLoad={(e) => {
        setLoadedSrc(src)
        onLoad?.(e)
      }}
      onError={(e) => {
        setFailedSrc(src)
        onError?.(e)
      }}
      {...props}
    />
  )
}
