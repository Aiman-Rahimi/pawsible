"use client";
import { useState } from "react";
import Image from "next/image";

export default function PetGallery({ photos, alt }: { photos: string[]; alt: string }) {
  const [i, setI] = useState(0);
  if (!photos.length) return <div className="gallery-main" />;
  return (
    <div>
      <div className="gallery-main" style={{ position: "relative" }}>
        <Image src={photos[i]} alt={alt} fill sizes="(min-width: 1024px) 680px, 100vw" priority />
      </div>
      {photos.length > 1 && (
        <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
          {photos.map((p, n) => (
            <button key={p} type="button" onClick={() => setI(n)} aria-label={`${n + 1} / ${photos.length}`} aria-pressed={n === i}
              style={{ position: "relative", width: 76, height: 76, borderRadius: 12, overflow: "hidden", border: n === i ? "2px solid var(--ink)" : "2px solid transparent", padding: 0, cursor: "pointer" }}>
              <Image src={p} alt="" fill sizes="76px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
