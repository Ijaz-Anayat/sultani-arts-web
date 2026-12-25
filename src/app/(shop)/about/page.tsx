import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { RevealOnScroll } from "@/components/reveal-on-scroll";
import { SITE_CONTACT } from "@/lib/constants";
import {
  HOME_PIECES,
  artUrl,
  fallbackHomeGalleries,
  galleriesFromCategories,
  pieceHref,
  roomUrl,
} from "@/lib/home-atelier-data";
import { getCategories } from "@/lib/queries";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "About the Atelier",
  description:
    "Sultani Arts is a Lahore atelier for handmade Islamic and Arabic calligraphy, canvas, and oil paintings crafted for contemporary homes.",
  path: "/about",
});

const CRAFT = [
  {
    n: "01",
    title: "Written by hand",
    text: "Trained calligraphers still sit with paper, ink, and silence. Classical proportion and rhythm stay at the centre of every composition.",
  },
  {
    n: "02",
    title: "Made to remain",
    text: "Museum-grade inks, gold leaf, archival grounds, and carefully chosen frames. Pieces are finished to live with, not only to hang.",
  },
  {
    n: "03",
    title: "Your words, composed",
    text: "Commission a verse, a name, or a blessing. We guide script, scale, and finish until the work belongs to one wall and one story.",
  },
  {
    n: "04",
    title: "Packed for the journey",
    text: "Artwork leaves the atelier with gallery-level care, tracking, and insurance — across Pakistan and worldwide.",
  },
] as const;

const WORKS = [
  { key: "kursi" as const, image: roomUrl("kursi", 1000) },
  { key: "dervish" as const, image: roomUrl("dervish", 1000) },
  { key: "loh" as const, image: roomUrl("loh", 1100) },
] as const;

export default async function AboutPage() {
  const categories = await getCategories().catch(() => []);
  const galleries = categories.length > 0 ? galleriesFromCategories(categories) : fallbackHomeGalleries();

  return (
    <main className="sf-about flex-1">
      <section className="sf-about-hero">
        <RevealOnScroll>
          <div className="sf-about-hero-copy">
            <p className="sf-kicker">The atelier</p>
            <h1>Calligraphy made to be lived with.</h1>
            <p className="sf-about-lead">
              Sultani Arts is a Lahore house for handmade Islamic and Arabic
              calligraphy, canvas, and oil painting — composed for contemporary
              rooms, and written with the care of the classical tradition.
            </p>
            <div className="sf-about-actions">
              <Link href="/shop" className="sf-btn">
                Shop the collection
              </Link>
              <Link href="/custom-order" className="sf-btn-ghost">
                Commission a piece
              </Link>
            </div>
          </div>
        </RevealOnScroll>
        <RevealOnScroll direction="left" delay={80}>
          <figure className="sf-about-hero-media">
            <Image
              src={roomUrl("bismillah", 1200)}
              alt="Bismillah calligraphy hung in a contemporary interior"
              fill
              priority
              sizes="(max-width: 960px) 100vw, 46vw"
              className="object-cover"
            />
            <figcaption>
              <span>Township, Lahore</span>
              <span>Crafted slowly, meant to remain</span>
            </figcaption>
          </figure>
        </RevealOnScroll>
      </section>

      <section className="sf-about-story">
        <div className="sf-about-wrap sf-about-story-grid">
          <RevealOnScroll>
            <div>
              <p className="sf-kicker">Our story</p>
              <h2>Where tradition meets contemporary art.</h2>
              <div className="sf-about-story-copy">
                <p>
                  Sultani Arts brings traditional calligraphy and modern artistic
                  design together for homes, offices, and personal collections.
                </p>
                <p>
                  Calligraphers who still work by hand compose those writings into
                  gold leaf panels, quiet prints, canvas, and architectural wall
                  pieces.
                </p>
                <p>
                  Every work is meant to be lived with. Not as decoration, but as a
                  daily companion of meaning, beauty, and cultural memory.
                </p>
              </div>
            </div>
          </RevealOnScroll>
          <RevealOnScroll delay={90}>
            <div className="sf-about-story-media">
              <div className="sf-about-story-main">
                <Image
                  src={artUrl("akbar", 900)}
                  alt="Framed Allahu Akbar calligraphy"
                  fill
                  sizes="(max-width: 960px) 100vw, 38vw"
                  className="object-cover"
                />
              </div>
              <div className="sf-about-story-side">
                <Image
                  src={roomUrl("kalimah", 800)}
                  alt="Kalimah Zikr calligraphy in a room setting"
                  fill
                  sizes="(max-width: 960px) 50vw, 22vw"
                  className="object-cover"
                />
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      <section className="sf-about-craft">
        <div className="sf-about-wrap">
          <RevealOnScroll>
            <div className="sf-about-head">
              <p className="sf-kicker">The practice</p>
              <h2>How a Sultani piece is made.</h2>
            </div>
          </RevealOnScroll>
          <div className="sf-about-craft-grid">
            {CRAFT.map((item, index) => (
              <RevealOnScroll key={item.n} delay={index * 70}>
                <article>
                  <span>{item.n}</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </article>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      <section className="sf-about-works">
        <div className="sf-about-wrap">
          <RevealOnScroll>
            <div className="sf-about-head sf-about-head-row">
              <div>
                <p className="sf-kicker">From the wall</p>
                <h2>Pieces from the atelier.</h2>
              </div>
              <Link href="/shop" className="sf-about-text-link">
                View all pieces
              </Link>
            </div>
          </RevealOnScroll>
          <div className="sf-about-works-grid">
            {WORKS.map((work, index) => {
              const piece = HOME_PIECES[work.key];
              return (
                <RevealOnScroll key={work.key} delay={index * 70}>
                  <Link href={pieceHref(work.key)} className="sf-about-work">
                    <div className="sf-about-work-media">
                      <Image
                        src={work.image}
                        alt={piece.d}
                        fill
                        sizes="(max-width: 639px) 100vw, (max-width: 959px) 50vw, 33vw"
                        className="object-cover"
                      />
                    </div>
                    <h3>{piece.n}</h3>
                    <p>{piece.c}</p>
                  </Link>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      <section className="sf-about-galleries">
        <div className="sf-about-wrap">
          <RevealOnScroll>
            <div className="sf-about-head">
              <p className="sf-kicker">Collections</p>
              <h2>The galleries.</h2>
            </div>
          </RevealOnScroll>
          <div className="sf-about-gallery-grid">
            {galleries.map((gallery, index) => (
              <RevealOnScroll key={gallery.slug} delay={index * 60}>
                <Link href={`/shop?category=${gallery.slug}`} className="sf-about-gallery">
                  <Image
                    src={gallery.image}
                    alt=""
                    fill
                    sizes="(max-width: 639px) 100vw, (max-width: 959px) 50vw, 25vw"
                    className="object-cover"
                  />
                  <div>
                    <h3>{gallery.name}</h3>
                    <p>
                      {gallery.count} {gallery.count === 1 ? "piece" : "pieces"}
                    </p>
                  </div>
                </Link>
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      <section className="sf-about-visit">
        <div className="sf-about-wrap sf-about-visit-grid">
          <RevealOnScroll>
            <div>
              <p className="sf-kicker">Visit or commission</p>
              <h2>A verse, a name, a blessing — written for one wall.</h2>
              <p>
                Come to the atelier in Township, Lahore, or send the words you
                would like written. We will guide script, composition, scale, and
                finish.
              </p>
            </div>
          </RevealOnScroll>
          <RevealOnScroll delay={80}>
            <div className="sf-about-visit-card">
              <p>{SITE_CONTACT.locationLine}</p>
              <a href={SITE_CONTACT.whatsappUrl} target="_blank" rel="noopener noreferrer">
                WhatsApp {SITE_CONTACT.phoneDisplay}
              </a>
              <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a>
              <div className="sf-about-actions">
                <Link href="/custom-order" className="sf-btn">
                  Begin a commission
                </Link>
                <Link href="/contact" className="sf-btn-ghost">
                  Contact the studio
                </Link>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>
    </main>
  );
}
