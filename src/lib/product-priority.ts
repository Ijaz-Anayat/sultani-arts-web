import type { ProductDTO } from "@/lib/types";

/** Admin default and missing-field fallback. Lower numbers appear first. */
export const DEFAULT_HOMEPAGE_PRIORITY = 20;

export function homepagePriority(product: { priority?: number | null }): number {
  const value = product.priority;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return DEFAULT_HOMEPAGE_PRIORITY;
  }
  return Math.min(DEFAULT_HOMEPAGE_PRIORITY, Math.max(1, Math.round(value)));
}

export function compareByHomepagePriority(
  a: Pick<ProductDTO, "priority" | "createdAt">,
  b: Pick<ProductDTO, "priority" | "createdAt">,
): number {
  const byPriority = homepagePriority(a) - homepagePriority(b);
  if (byPriority !== 0) return byPriority;
  const timeA = a.createdAt ? Date.parse(String(a.createdAt)) : 0;
  const timeB = b.createdAt ? Date.parse(String(b.createdAt)) : 0;
  const aValid = Number.isFinite(timeA) ? timeA : 0;
  const bValid = Number.isFinite(timeB) ? timeB : 0;
  return bValid - aValid;
}
