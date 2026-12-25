import { getCategories, getFrames, getProducts } from "@/lib/queries";
import type { FrameDTO, ProductDTO } from "@/lib/types";

const SIZE_ORDER = new Map([
  ["small", 0],
  ["medium", 1],
  ["large", 2],
]);

const FALLBACK_TYPES = [
  {
    name: "Canvas",
    slug: "canvas",
    sizes: [
      { label: "Small (12x16 in)", price: 280 },
      { label: "Medium (16x20 in)", price: 950 },
      { label: "Large (20x24 in)", price: 1600 },
    ],
  },
  {
    name: "Oil Painting",
    slug: "oil-painting",
    sizes: [
      { label: "Small (12x16 in)", price: 300 },
      { label: "Medium (16x20 in)", price: 1200 },
      { label: "Large (20x24 in)", price: 2000 },
    ],
  },
  {
    name: "Calligraphy",
    slug: "calligraphy",
    sizes: [
      { label: "Small (12x16 in)", price: 350 },
      { label: "Medium (16x20 in)", price: 1100 },
      { label: "Large (20x24 in)", price: 1800 },
    ],
  },
] as const;

export type CustomPaintingType = {
  name: string;
  slug: string;
  framesEnabled: boolean;
  sizes: Array<{ label: string; price: number }>;
};

export type CustomOrderOptions = {
  paintingTypes: CustomPaintingType[];
  frames: FrameDTO[];
};

function productCategoryId(product: ProductDTO) {
  return typeof product.category === "string" ? product.category : product.category._id;
}

function canonicalSizeKey(label: string) {
  const category = label.trim().match(/^(small|medium|large)\b/i)?.[1]?.toLowerCase() ?? "";
  const dimensions = label.match(/(\d+)\s*[x×]\s*(\d+)/i);
  if (!dimensions) return label.trim().toLowerCase().replace(/\s+/g, " ");
  return `${category || "size"}:${dimensions[1]}x${dimensions[2]}`;
}

function sizeLabelScore(label: string) {
  return (/\(\s*\d+\s*x\s*\d+\s*in\s*\)/i.test(label) ? 0 : 2) + (/\s{2,}/.test(label) || !label.includes(")") ? 1 : 0);
}

function pickCheaperSize(
  current: { label: string; price: number } | undefined,
  next: { label: string; price: number },
) {
  if (!current) return next;
  if (next.price < current.price) return next;
  if (next.price > current.price) return current;
  return sizeLabelScore(next.label) < sizeLabelScore(current.label) ? next : current;
}

export async function getCustomOrderOptions(): Promise<CustomOrderOptions> {
  const [categoriesResult, productsResult, framesResult] = await Promise.allSettled([
    getCategories(),
    getProducts(),
    getFrames(),
  ]);
  const categories = categoriesResult.status === "fulfilled" ? categoriesResult.value : [];
  const products = productsResult.status === "fulfilled" ? productsResult.value : [];
  const frames = framesResult.status === "fulfilled" ? framesResult.value : [];

  const paintingTypes = categories
    .filter((category) => /calligraphy|canvas|oil|painting/i.test(`${category.name} ${category.slug}`))
    .map((category) => {
      const prices = new Map<string, { label: string; price: number }>();

      for (const product of products.filter((entry) => productCategoryId(entry) === category._id)) {
        for (const size of product.sizes) {
          const key = canonicalSizeKey(size.label);
          prices.set(key, pickCheaperSize(prices.get(key), { label: size.label, price: size.price }));
        }
      }

      const fallback = FALLBACK_TYPES.find((type) => type.slug === category.slug);
      const sizes = prices.size > 0
        ? [...prices.values()]
        : fallback?.sizes.map((size) => ({ ...size })) ?? [];

      return {
        name: category.name,
        slug: category.slug,
        framesEnabled: category.framesEnabled === true,
        sizes: sizes
          .sort((left, right) => {
            const leftRank = SIZE_ORDER.get(left.label.split(" ")[0].toLowerCase()) ?? 3;
            const rightRank = SIZE_ORDER.get(right.label.split(" ")[0].toLowerCase()) ?? 3;
            return leftRank - rightRank || left.label.localeCompare(right.label);
          }),
      };
    })
    .filter((type) => type.sizes.length > 0);

  return {
    paintingTypes: paintingTypes.length > 0
      ? paintingTypes
      : FALLBACK_TYPES.map((type) => ({ ...type, framesEnabled: false, sizes: type.sizes.map((size) => ({ ...size })) })),
    frames,
  };
}