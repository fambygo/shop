"use client"

import { useEffect, useRef, useState } from "react"
import NextImage, { type ImageProps } from "next/image"
import { cn } from "cn"

// Use this instead of a raw <img>: a pulsing skeleton background shows until the image has loaded.
// Built on next/image (resized, modern formats). It renders a bare <img> (no wrapper), so parent selectors like Card's first-child image rules keep working.
// Always pass `sizes` (the rendered width) so the browser downloads the smallest file that fits.
type Props = Omit<ImageProps, "src" | "width" | "height" | "fill"> & { src: string }

export function Image({ className, src, alt, onLoad, onError, ...props }: Props) {
  const ref = useRef<HTMLImageElement>(null)
  const [loadedSrc, setLoadedSrc] = useState<string>()
  const [failedSrc, setFailedSrc] = useState<string>()
  const loaded = loadedSrc === src
  const failed = failedSrc === src

  // An image that finished loading before hydration never fires React's onLoad
  useEffect(() => {
    const img = ref.current
    if (img?.complete && img.naturalWidth > 0) setLoadedSrc(src)
  }, [src])

  return (
    <NextImage
      ref={ref}
      src={src}
      alt={alt}
      // Uploads are at most 1200px on the long side; CSS decides the displayed size
      width={1200}
      height={1200}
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
