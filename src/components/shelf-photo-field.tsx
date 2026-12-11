"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, X } from "lucide-react";

export function ShelfPhotoField() {
  const [preview, setPreview] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      setPreview(null);
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(file));
  }

  function clear() {
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        name="photo"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleChange}
        className="sr-only"
        aria-label="Shelf photo"
      />

      {preview ? (
        <div className="relative overflow-hidden rounded-2xl border border-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={preview}
            alt="Selected shelf"
            className="h-36 w-full object-cover"
          />
          <span className="absolute bottom-2 left-2 rounded-full bg-forest/90 px-2.5 py-1 text-[10px] font-semibold text-cream">
            Photo attached
          </span>
          <button
            type="button"
            onClick={clear}
            className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-cream/90 text-ink shadow-soft transition-colors hover:bg-cream"
            aria-label="Remove photo"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-line bg-paper/50 px-4 py-7 text-center transition-colors hover:border-forest/30 hover:bg-paper"
        >
          <span className="grid h-9 w-9 place-items-center rounded-full bg-cream text-forest shadow-soft">
            <Camera className="h-4 w-4" />
          </span>
          <span className="text-xs font-semibold">Attach a shelf photo</span>
          <span className="text-[10px] text-muted">
            JPG, PNG or WebP · up to 8 MB
          </span>
        </button>
      )}

      <p className="mt-1.5 text-[10px] leading-relaxed text-muted">
        Optional, but a timestamped snap is stronger evidence for shoppers.
      </p>
    </div>
  );
}
