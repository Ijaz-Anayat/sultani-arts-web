"use client";

import { useState } from "react";
import Link from "next/link";
import type { HomeGallery } from "@/lib/home-atelier-data";

function defaultActiveIndex(galleries: HomeGallery[]) {
  const canvas = galleries.findIndex((gallery) => gallery.slug === "canvas");
  if (canvas >= 0) return canvas;
  if (galleries.length === 0) return 0;
  return Math.min(2, galleries.length - 1);
}

export function Galleries({ galleries }: { galleries: HomeGallery[] }) {
  const items = galleries;
  const [active, setActive] = useState(() => defaultActiveIndex(items));

  if (items.length === 0) return null;

  return (
    <section className="arch" id="galleries">
      <h2>The galleries</h2>
      <div className="ag" data-n={Math.min(items.length, 8)}>
        {items.map((gallery, index) => (
          <Link
            key={gallery.slug}
            href={`/shop?category=${gallery.slug}`}
            className={index === active ? "on" : undefined}
            onPointerEnter={() => setActive(index)}
            onFocus={() => setActive(index)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={gallery.image} alt="" />
            <div>
              <h3>{gallery.name}</h3>
              {gallery.count} {gallery.count === 1 ? "piece" : "pieces"}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
