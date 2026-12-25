"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart } from "lucide-react";
import { PriceDisplay } from "@/components/price-display";
import { RevealOnScroll } from "@/components/reveal-on-scroll";
import { useStore } from "@/components/store-provider";
import { getDiscountedPrice } from "@/lib/pricing";
import { findFirstAvailableSizeIndex, isSizeInStock } from "@/lib/product-sizes";
import { resolveProductImage, SITE_IMAGES } from "@/lib/site-images";
import type { ProductDTO } from "@/lib/types";

function ProductCardTitle({
  title,
  href,
  compact,
}: {
  title: string;
  href: string;
  compact: boolean;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [clamped, setClamped] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const checkClamp = () => {
      setClamped(element.scrollHeight > element.clientHeight + 1);
    };

    checkClamp();
    window.addEventListener("resize", checkClamp);
    return () => window.removeEventListener("resize", checkClamp);
  }, [title]);

  return (
    <div className="min-h-[4.15rem] sm:min-h-0">
      <Link href={href}>
        <h3
          ref={ref}
          className={`font-serif leading-snug text-ink line-clamp-2 sm:line-clamp-3 ${
            compact ? "text-[0.92rem] sm:text-[1.05rem]" : "text-[1.02rem] sm:text-[1.35rem]"
          }`}
        >
          {title}
        </h3>
      </Link>
      <div className="mt-0.5 h-4 sm:h-auto">
        {clamped ? (
          <Link
            href={href}
            className="inline-block font-sans text-[0.58rem] tracking-[0.14em] text-burnt-orange uppercase sm:text-[0.62rem]"
          >
            View more
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export function ProductCard({
  product,
  compact = false,
}: {
  product: ProductDTO;
  compact?: boolean;
}) {
  const { addToCart, toggleWishlist, isWishlisted, setCartOpen, globalDiscountPercent } =
    useStore();
  const saved = isWishlisted(product._id);
  const image = resolveProductImage(product.images[0]);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const imageSrc = failedImage === image ? SITE_IMAGES.productFallback : image;
  const categoryName =
    typeof product.category === "object" ? product.category.name : "";
  const defaultSizeIndex = findFirstAvailableSizeIndex(product.sizes);
  const defaultSize = product.sizes[defaultSizeIndex];
  const productDiscountPercent = product.discountPercent ?? 0;
  const fromOriginal = product.sizes.length
    ? Math.min(...product.sizes.map((entry) => entry.price))
    : 0;
  const canAdd =
    product.inStock && product.sizes.some((entry) => isSizeInStock(entry)) && defaultSize;

  function handleAdd() {
    if (!defaultSize || !canAdd) return;
    const discountedPrice = getDiscountedPrice(
      defaultSize.price,
      globalDiscountPercent,
      productDiscountPercent,
    );
    addToCart({
      productId: product._id,
      title: product.title,
      image,
      size: defaultSize.label,
      price: discountedPrice,
      originalPrice: defaultSize.price,
    });
    setCartOpen(true);
  }

  return (
    <RevealOnScroll className="product-card-reveal h-full">
      <article className="group flex h-full min-w-0 flex-col">
      <div className={`sf-card-media relative overflow-hidden rounded-[6px] bg-parchment ${compact ? "mb-2 sm:mb-3" : "mb-3 sm:mb-4"}`}>
        <Link
          href={`/product/${product._id}`}
          className="relative block aspect-square w-full overflow-hidden"
        >
          <Image
            src={imageSrc}
            alt={product.title}
            fill
            onError={() => setFailedImage(image)}
            className="object-contain object-center"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
          />
        </Link>
        <button
          type="button"
          onClick={() => toggleWishlist(product._id)}
          className={`absolute top-2 right-2 flex h-9 w-9 items-center justify-center bg-ivory/90 text-ink transition-colors hover:text-burnt-orange sm:top-3 sm:right-3 sm:h-10 sm:w-10 ${
            saved ? "text-burnt-orange" : ""
          }`}
          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart
            size={16}
            strokeWidth={1.5}
            className={saved ? "fill-burnt-orange" : ""}
          />
        </button>
        {canAdd ? (
          <button
            type="button"
            onClick={handleAdd}
            className="sf-btn sf-card-add"
          >
            Add to Cart
          </button>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col">
        <p className="sf-kicker truncate text-[0.78rem]">
          {categoryName}
        </p>
        <div className="mt-1">
          <ProductCardTitle
            title={product.title}
            href={`/product/${product._id}`}
            compact={compact}
          />
        </div>
        <div className="mt-auto pt-1.5 sm:pt-2">
          <p className="font-sans tracking-wide text-ink-soft">
            <PriceDisplay
              originalPrice={fromOriginal}
              globalDiscountPercent={globalDiscountPercent}
              productDiscountPercent={productDiscountPercent}
              prefix="From "
              size="sm"
            />
          </p>
          {!canAdd ? (
            <p className="mt-3 font-sans text-[0.62rem] tracking-[0.14em] text-muted uppercase">
              Out of stock
            </p>
          ) : null}
        </div>
      </div>
      </article>
    </RevealOnScroll>
  );
}
