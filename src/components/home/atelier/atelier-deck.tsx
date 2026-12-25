"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { DECK_KEYS, HOME_PIECES, artUrl, pieceHref } from "@/lib/home-atelier-data";
import { loop, lerp, pin, prefersReducedMotion } from "@/lib/home-atelier-motion";
import { PiecePrice } from "@/components/home/atelier/piece-price";

export function AtelierDeck() {
  const sectionRef = useRef<HTMLElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const cardsRoot = cardsRef.current;
    const capRoot = capRef.current;
    if (!section || !cardsRoot || !capRoot) return;

    const cards = [...cardsRoot.querySelectorAll<HTMLElement>(".piece")];
    const captions = [...capRoot.querySelectorAll<HTMLElement>(":scope > div")];
    if (!cards.length) return;

    let current = 0;
    let active = -1;
    const lastIndex = DECK_KEYS.length - 1;

    const place = () => {
      const width = cards[0].offsetWidth;
      if (!width) return;
      cards.forEach((el, index) => {
        const delta = index - current;
        const abs = Math.abs(delta);
        el.style.transform = `translate3d(${delta * width * 1.12}px, ${46 * Math.pow(abs, 1.5)}px, 0) rotate(${delta * 7}deg) scale(${Math.max(0.8, 1 - abs * 0.07)})`;
        el.style.filter = `brightness(${Math.max(0.45, 1 - abs * 0.28)})`;
        el.style.zIndex = String(Math.round(50 - abs * 10));
        el.inert = abs > 0.6;
      });
      const next = Math.round(current);
      if (next !== active) {
        active = next;
        captions.forEach((el, index) => el.classList.toggle("on", index === next));
      }
    };

    place();
    window.addEventListener("resize", place);

    const reduced = prefersReducedMotion();
    const onScroll = () => {
      current = Math.round(pin(section) * lastIndex);
      place();
    };
    if (reduced) {
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    const stopLoop = loop(section, () => {
      const goal = pin(section) * lastIndex;
      if (Math.abs(goal - current) > 0.0005) {
        current = lerp(current, goal, 0.12);
        place();
      }
    });

    return () => {
      window.removeEventListener("resize", place);
      if (reduced) window.removeEventListener("scroll", onScroll);
      stopLoop();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="deck"
      id="atelier"
      style={{ height: `calc(100svh + ${DECK_KEYS.length - 1} * 440px)` }}
    >
      <div className="stage">
        <h2>From the atelier wall</h2>
        <div ref={cardsRef} className="cards">
          {DECK_KEYS.map((key) => {
            const piece = HOME_PIECES[key];
            return (
              <Link
                key={key}
                className="piece"
                href={pieceHref(key)}
                aria-label={piece.n}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={artUrl(key, 700)} alt={`${piece.n}, ${piece.d}`} />
              </Link>
            );
          })}
        </div>
        <div ref={capRef} className="cap" aria-live="polite">
          {DECK_KEYS.map((key) => {
            const piece = HOME_PIECES[key];
            return (
              <div key={key}>
                <h3>{piece.n}</h3>
                <p>
                  {piece.d}, from <PiecePrice pieceKey={key} />
                </p>
                <Link href={pieceHref(key)}>View this piece</Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
