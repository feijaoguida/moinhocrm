"use client";

import { useState } from "react";

export interface ProductGalleryImage {
  src: string;
  alt: string;
}

export function ProductGallery({ images }: { images: ProductGalleryImage[] }) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) {
    return null;
  }

  const safeIndex = activeIndex >= 0 && activeIndex < images.length ? activeIndex : 0;
  const activeImage = images[safeIndex];

  return (
    <div className="flex flex-col gap-4">
      <div className="aspect-[16/10] overflow-hidden rounded-md border border-[#D4D6D9] bg-[#241F21]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={activeImage.src} alt={activeImage.alt} className="h-full w-full object-cover" />
      </div>

      {images.length > 1 ? (
        <div className="grid grid-cols-3 gap-4">
          {images.map((image, idx) => {
            const isActive = idx === safeIndex;
            return (
              <button
                key={`${image.src}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Visualizar imagem ${idx + 1}: ${image.alt}`}
                aria-pressed={isActive}
                className={`aspect-[4/3] overflow-hidden rounded bg-[#241F21] transition-colors ${
                  isActive
                    ? "border-2 border-[#F58321]"
                    : "border border-[#D4D6D9] hover:border-[#F58321]"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.src} alt={image.alt} className="h-full w-full object-cover" />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
