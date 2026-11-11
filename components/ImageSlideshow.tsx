"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useVisibleMedia } from "@/lib/useVisibleMedia";

interface ImageSlideshowProps {
  images: string[];
  alt: string;
  /** Pasado a next/image para hint de responsive sizing. */
  sizes?: string;
  /** Cada cuántos milisegundos cambia la imagen. Default: 3s. */
  intervalMs?: number;
  /** Si la primera imagen debe cargarse con prioridad (LCP). */
  priority?: boolean;
  /** Cómo ajustar la imagen al contenedor. Default: 'cover'. */
  objectFit?: "cover" | "contain";
}

/**
 * Monta la foto actual y la anterior para hacer un fade sin descargar toda la galería.
 * El contenedor padre tiene que ser `relative` y
 * con un alto definido (aspect-ratio o h-*).
 */
export function ImageSlideshow({
  images,
  alt,
  sizes,
  intervalMs = 3000,
  priority = false,
  objectFit = "cover",
}: ImageSlideshowProps) {
  const [{ index, previous }, setSlide] = useState({ index: 0, previous: -1 });
  const { ref, visible } = useVisibleMedia();
  const imagesKey = images.join("|");

  useEffect(() => { setSlide({ index: 0, previous: -1 }); }, [imagesKey]);

  useEffect(() => {
    if (!visible || images.length <= 1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      setSlide(({ index }) => ({ index: (index + 1) % images.length, previous: index }));
    }, intervalMs);
    return () => clearInterval(t);
  }, [images.length, intervalMs, visible]);

  return (
    <div ref={ref} className="absolute inset-0">
      {images.map((src, i) => (i === index || i === previous) ? (
        <Image
          key={src}
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority && i === 0}
          className={`${objectFit === "contain" ? "object-contain" : "object-cover"} transition-opacity duration-700 ${
            i === index ? "opacity-100" : "opacity-0"
          }`}
        />
      ) : null)}
    </div>
  );
}
