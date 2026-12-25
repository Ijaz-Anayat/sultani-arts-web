import type { Metadata } from "next";
import { HomeAtelier } from "@/components/home/atelier/home-atelier";
import { JsonLd } from "@/components/json-ld";
import { SITE_CONTACT } from "@/lib/constants";
import {
  fallbackSalonPieces,
  galleriesFromCategories,
  SALON_LIMIT,
  type HomeSalonPiece,
} from "@/lib/home-atelier-data";
import { homeFontClassName } from "@/lib/home-fonts";
import { getDiscountedPrice } from "@/lib/pricing";
import { compareByHomepagePriority } from "@/lib/product-priority";
import { getCategories, getGlobalDiscountPercent, getProducts } from "@/lib/queries";
import { SITE_DESCRIPTION, SITE_NAME, absoluteUrl, pageMetadata } from "@/lib/seo";
import type { ProductDTO } from "@/lib/types";

export const metadata: Metadata = pageMetadata({
  title: "Handmade Islamic Calligraphy",
  description: SITE_DESCRIPTION,
  path: "/",
});

function pickSalonProducts(products: ProductDTO[]): ProductDTO[] {
  return [...products]
    .filter((product) => (product.images ?? []).length > 0)
    .sort(compareByHomepagePriority)
    .slice(0, SALON_LIMIT);
}

function salonFromProducts(
  products: ProductDTO[],
  globalDiscountPercent: number,
): HomeSalonPiece[] {
  return products.map((product) => {
    const sizes = product.sizes ?? [];
    const originals = sizes
      .map((size) => size.price)
      .filter((price) => Number.isFinite(price));
    const original = originals.length > 0 ? Math.min(...originals) : 0;
    const price = getDiscountedPrice(
      original,
      globalDiscountPercent,
      product.discountPercent,
    );
    const category =
      typeof product.category === "object" && product.category
        ? product.category.name
        : "";
    const images = product.images ?? [];

    return {
      id: product._id,
      title: product.title,
      category,
      image: images[0] ?? "",
      hoverImage: images[1],
      price,
      compareAt: price < original ? original : undefined,
    };
  });
}

export default async function Home() {
  const categories = await getCategories().catch(() => []);
  const [products, globalDiscountPercent] = await Promise.all([
    getProducts().catch(() => []),
    getGlobalDiscountPercent().catch(() => 0),
  ]);

  const galleries = galleriesFromCategories(categories);
  const salonPieces =
    products.length > 0
      ? salonFromProducts(pickSalonProducts(products), globalDiscountPercent)
      : fallbackSalonPieces();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Organization",
          name: SITE_NAME,
          url: absoluteUrl("/"),
          email: SITE_CONTACT.email,
          telephone: SITE_CONTACT.phone,
          address: {
            "@type": "PostalAddress",
            addressLocality: SITE_CONTACT.location,
            addressCountry: "PK",
          },
          sameAs: [SITE_CONTACT.instagram, SITE_CONTACT.facebook],
        }}
      />
      <HomeAtelier
        className={homeFontClassName}
        galleries={galleries}
        salonPieces={salonPieces}
      />
    </>
  );
}
