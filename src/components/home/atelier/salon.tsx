"use client";

import type { PointerEvent } from "react";
import Link from "next/link";
import type { HomeSalonPiece } from "@/lib/home-atelier-data";
import { formatPrice } from "@/lib/pricing";

function SalonPrice({ piece }: { piece: HomeSalonPiece }) {
  return (
    <>
      {formatPrice(piece.price)}
      {piece.compareAt ? (
        <>
          {" "}
          <s>{formatPrice(piece.compareAt)}</s>
        </>
      ) : null}
    </>
  );
}

export function Salon({ pieces }: { pieces: HomeSalonPiece[] }) {
  const onEnter = (event: PointerEvent<HTMLAnchorElement>) => {
    const photo = event.currentTarget.querySelector(".ph");
    if (!(photo instanceof HTMLElement)) return;
    const box = photo.getBoundingClientRect();
    event.currentTarget.style.setProperty("--x", `${event.clientX - box.left}px`);
    event.currentTarget.style.setProperty("--y", `${event.clientY - box.top}px`);
  };

  if (pieces.length === 0) return null;

  return (
    <section className="salon" id="pieces">
      <div className="sh">
        <h2>More from the atelier</h2>
        <p>
          <span className="hv">Hover a photo to bring the artwork closer. </span>
          Prices are now up to 60% off.
        </p>
      </div>
      <div className="sg">
        {pieces.map((piece) => (
          <Link
            key={piece.id}
            href={`/product/${piece.id}`}
            onPointerEnter={onEnter}
          >
            <div className="ph">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={piece.image} alt={`${piece.title}, ${piece.category}`} />
              {piece.hoverImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={piece.hoverImage} alt="" />
              ) : null}
            </div>
            <h3>{piece.title}</h3>
            {piece.category}
            <br />
            <SalonPrice piece={piece} />
          </Link>
        ))}
      </div>
      <Link className="btn" href="/shop">
        View all pieces
      </Link>
    </section>
  );
}
