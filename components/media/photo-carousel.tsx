'use client';
import Image from 'next/image';
import { AutoCarousel } from '@/components/ui/auto-carousel';
import type { GalleryImage } from './gallery-grid';

/** Carrusel de fotos: avanza una cada 3 segundos y al tocar una se abre ampliada. */
export function PhotoCarousel({ images, onOpen, previousLabel, nextLabel }: {
  images: GalleryImage[];
  onOpen?: (index: number) => void;
  previousLabel?: string;
  nextLabel?: string;
}) {
  return (
    <AutoCarousel
      framed
      intervalMs={3000}
      previousLabel={previousLabel}
      nextLabel={nextLabel}
      items={images.map((image, i) => ({
        key: image.src,
        node: (
          <button
            type="button"
            onClick={() => onOpen?.(i)}
            className="group block w-full rounded-soft bg-nm-surface p-2.5 shadow-soft nm-transition hover:shadow-soft-lg sm:p-3"
          >
            <span className="relative block aspect-[4/5] overflow-hidden rounded-soft-sm shadow-soft-inset">
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes="(max-width: 767px) 90vw, 33vw"
                className="size-full object-cover nm-transition group-hover:scale-105"
              />
            </span>
          </button>
        ),
      }))}
    />
  );
}
