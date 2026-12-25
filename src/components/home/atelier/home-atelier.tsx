import { WallHero } from "@/components/home/atelier/wall-hero";
import { Galleries } from "@/components/home/atelier/galleries";
import { AtelierDeck } from "@/components/home/atelier/atelier-deck";
import { Salon } from "@/components/home/atelier/salon";
import { Faq } from "@/components/home/atelier/faq";
import { HomeFooter } from "@/components/home/atelier/home-footer";
import type { HomeGallery, HomeSalonPiece } from "@/lib/home-atelier-data";
import "@/styles/home-atelier.css";

export function HomeAtelier({
  className,
  galleries,
  salonPieces,
}: {
  className: string;
  galleries: HomeGallery[];
  salonPieces: HomeSalonPiece[];
}) {
  return (
    <div className={`home-atelier ${className}`}>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <main id="main">
        <WallHero />
        <Galleries galleries={galleries} />
        <AtelierDeck />
        <Salon pieces={salonPieces} />
        <Faq />
      </main>
      <HomeFooter />
    </div>
  );
}
