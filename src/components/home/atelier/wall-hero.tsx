"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  FRAME_FINISHES,
  HOME_PIECES,
  WALL_COLORS,
  WALL_FAN_KEYS,
  artUrl,
  pieceHref,
} from "@/lib/home-atelier-data";
import { prefersReducedMotion } from "@/lib/home-atelier-motion";
import { PiecePrice } from "@/components/home/atelier/piece-price";

const DEFAULT_WALL = 4;
const DEFAULT_FAN = 0;
const FAN_CENTER = 3;

export function WallHero() {
  const [wallIndex, setWallIndex] = useState(DEFAULT_WALL);
  const [frame, setFrame] = useState<(typeof FRAME_FINISHES)[number]["value"]>("black");
  const [cur, setCur] = useState(DEFAULT_FAN);
  const [shown, setShown] = useState(DEFAULT_FAN);

  const wall = WALL_COLORS[wallIndex];
  const shownKey = WALL_FAN_KEYS[shown];
  const shownPiece = HOME_PIECES[shownKey];

  const hangRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const curRef = useRef(DEFAULT_FAN);
  const busyRef = useRef(0);
  const prevShownRef = useRef(DEFAULT_FAN);

  const fit = useCallback(() => {
    const frameEl = frameRef.current;
    if (!frameEl) return;
    const mobile = window.innerWidth < 961;
    const area = mobile
      ? Math.min(window.innerWidth * 0.5, 240)
      : Math.min(window.innerWidth * 0.22, window.innerHeight * 0.28, 300);
    const ratio = HOME_PIECES[WALL_FAN_KEYS[curRef.current]].r ?? 1;
    const maxWidth = mobile ? window.innerWidth * 0.7 : window.innerWidth * 0.28;
    let height = area / Math.sqrt(ratio);
    height = Math.min(height, maxWidth / ratio, mobile ? 260 : window.innerHeight * 0.3);
    frameEl.style.setProperty("--h", `${height}px`);
    frameEl.style.setProperty("--r", String(ratio));
  }, []);

  const swing = useCallback(() => {
    const hang = hangRef.current;
    if (!hang) return;
    hang.classList.remove("drop");
    void hang.offsetWidth;
    hang.classList.add("drop");
  }, []);

  const go = useCallback(
    (index: number) => {
      if (index === curRef.current) {
        swing();
        return;
      }
      curRef.current = index;
      setCur(index);
      hangRef.current?.classList.remove("drop");
      hangRef.current?.classList.add("off");
      window.clearTimeout(busyRef.current);
      busyRef.current = window.setTimeout(
        () => setShown(index),
        prefersReducedMotion() ? 0 : 320,
      );
    },
    [swing],
  );

  useEffect(() => {
    fit();
    if (prevShownRef.current === shown) return;
    prevShownRef.current = shown;
    const hang = hangRef.current;
    const image = imgRef.current;
    const reveal = () => {
      hang?.classList.remove("off");
      swing();
    };
    if (image?.decode) {
      void image.decode().then(reveal, reveal);
    } else {
      reveal();
    }
  }, [shown, fit, swing]);

  useEffect(() => {
    fit();
    window.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      window.clearTimeout(busyRef.current);
    };
  }, [fit]);

  return (
    <section
      className="wall"
      id="top"
      style={{
        ["--wall" as string]: `var(${wall.token})`,
        ["--on" as string]: wall.lightOn ? "var(--ivory)" : "var(--ink)",
      }}
    >
      <div className="sun" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="skirt" aria-hidden="true" />

      <div className="say">
        <h1>Hang it before you buy it</h1>
        <p>Pick your wall colour, choose a frame, then try our calligraphy and art prints on it.</p>
        <div className="ctl">
          <fieldset
            id="walls"
            onChange={(event) => {
              const target = event.target;
              if (target instanceof HTMLInputElement && target.name === "wall") {
                setWallIndex(Number(target.value));
              }
            }}
          >
            <legend>Wall</legend>
            {WALL_COLORS.map((color, index) => (
              <label
                key={color.name}
                className="sw"
                title={color.name}
                style={{ ["--c" as string]: `var(${color.token})` }}
              >
                <input
                  type="radio"
                  name="wall"
                  value={index}
                  aria-label={color.name}
                  defaultChecked={index === DEFAULT_WALL}
                />
                <i />
              </label>
            ))}
          </fieldset>
          <fieldset
            id="frames"
            onChange={(event) => {
              const target = event.target;
              if (target instanceof HTMLInputElement && target.name === "frame") {
                const next = FRAME_FINISHES.find((finish) => finish.value === target.value);
                if (next) setFrame(next.value);
              }
            }}
          >
            <legend>Frame</legend>
            {FRAME_FINISHES.map((finish) => (
              <label
                key={finish.value}
                className="sw fr"
                title={finish.name}
                style={{ ["--c" as string]: finish.swatch }}
              >
                <input
                  type="radio"
                  name="frame"
                  value={finish.value}
                  aria-label={finish.name}
                  defaultChecked={finish.value === "black"}
                />
                <i />
              </label>
            ))}
          </fieldset>
        </div>
      </div>

      <div className="hangzone" data-f={frame}>
        <div ref={hangRef} className="hang drop" onClick={swing}>
          <svg viewBox="0 0 200 76" aria-hidden="true">
            <path d="M20 76 100 2l80 74" />
          </svg>
          <div
            ref={frameRef}
            className="frame"
            style={{
              ["--h" as string]: "280px",
              ["--r" as string]: String(HOME_PIECES[WALL_FAN_KEYS[DEFAULT_FAN]].r ?? 1),
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={artUrl(shownKey, 900)}
              alt={`${shownPiece.n}, ${shownPiece.d}`}
            />
          </div>
        </div>
        <div className="label" aria-live="polite">
          <h3>{shownPiece.n}</h3>
          {shownPiece.d}
          <br />
          From <PiecePrice pieceKey={shownKey} />
          <br />
          <Link href={pieceHref(shownKey)}>View this piece</Link>
        </div>
      </div>

      <div className="fan" role="group" aria-label="Choose a piece to hang">
        {WALL_FAN_KEYS.map((key, index) => (
          <button
            key={key}
            type="button"
            style={{
              ["--o" as string]: index - FAN_CENTER,
              ["--ao" as string]: Math.abs(index - FAN_CENTER),
              zIndex: 10 - Math.abs(index - FAN_CENTER),
            }}
            aria-pressed={index === cur}
            aria-label={`Hang ${HOME_PIECES[key].n}`}
            onClick={() => go(index)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={artUrl(key, 300)} alt="" />
          </button>
        ))}
      </div>
    </section>
  );
}
