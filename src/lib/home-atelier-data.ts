export type HomePiece = {
  n: string;
  d: string;
  c: string;
  p: string;
  w: string;
  id: string;
  f: string;
  crop?: [number, number, number, number];
  r?: number;
};

export const CDN = "https://res.cloudinary.com/ufutnnr6/image/upload/";

export const HOME_PIECES: Record<string, HomePiece> = {
  kalimah: { n: "Kalimah Zikr", d: "Calligraphy wall art in brown and beige", c: "Wall decoration", p: "1,400", w: "3,500", id: "6ae0a90a1ca916fe7d6ff004", f: "lhahub0vuqkm2yskoqgv", crop: [0.312, 0.395, 0.413, 0.535], r: 0.676 },
  bismillah: { n: "Bismillah in Emerald", d: "Islamic wall frame", c: "Wall decoration", p: "960", w: "2,400", id: "6ae0d59b52c2c960d3a19ca5", f: "pqnaf4u85rrxqoplmptz", crop: [0.396, 0.094, 0.38, 0.44], r: 0.717 },
  dervish: { n: "Whirling Dervish", d: "Spiritual Sufi art print", c: "Wall decoration", p: "1,400", w: "3,500", id: "6ae0a7f81ca916fe7d6ff003", f: "o5erprikani9fyjqg7h2", crop: [0.217, 0.258, 0.508, 0.585], r: 0.695 },
  akbar: { n: "Allahu Akbar", d: "Framed Kaaba calligraphy", c: "Wall decoration", p: "960", w: "2,400", id: "6ae0861419a0211b8a5cb337", f: "f10k938vwgu3acaoa2a0", crop: [0.121, 0.078, 0.772, 0.847], r: 0.645 },
  kursi: { n: "Ayatul Kursi", d: "Blue and gold calligraphy on canvas", c: "Canvas", p: "12,350", w: "13,000", id: "6ac66997e936cddfd487d8ef", f: "wyxbsi0xco8yrtwkeqgw", crop: [0.396, 0.075, 0.41, 0.545], r: 0.664 },
  sunset: { n: "Mountain Sunset", d: "Bedroom art for a calm apartment", c: "Wall art", p: "13,500", w: "15,000", id: "6adf90d54703b84042639016", f: "mulm2y8lfegoghstxb0n", crop: [0.408, 0.128, 0.515, 0.415], r: 0.829 },
  sabr: { n: "Sabr & Hasbunallah", d: "Framed set of three", c: "Wall decoration", p: "2,000", w: "5,000", id: "6ae0df434660cc3be97ff275", f: "drxapxtlx840oajbb92u", crop: [0.382, 0.26, 0.24, 0.28], r: 0.686 },
  loh: { n: "Loh-e-Qurani", d: "Hand-painted panoramic canvas, gold frame", c: "Oil painting", p: "4,050", w: "4,500", id: "6a86ddd3288887b779ac5019", f: "on05gapdztgsdhzo9skn", crop: [0.26, 0.25, 0.52, 0.34], r: 2.04 },
  mashallah: { n: "MashAllah", d: "Handmade calligraphy wall art", c: "Oil painting", p: "1,260", w: "1,800", id: "6b2aa547fbdba73543c5f3b2", f: "uimxlvh7jw3fnsxmpyfx", crop: [0, 0, 1, 1], r: 2.06 },
  persian: { n: "Sabr Shukr Tawakkul", d: "Set of three, inspired by red Persian rugs", c: "Wall decoration", p: "1,720", w: "4,300", id: "6adfbe03e3b6a0de094a882c", f: "ymyeb0jg05xvcinsmflt" },
  multi: { n: "Multicolour Abstract", d: "Islamic calligraphy canvas", c: "Canvas", p: "9,000", w: "", id: "6ab464565819ba112a5d0717", f: "akjxjrhm2jjm1zt0yzlx" },
  kun: { n: "Kun Faya Kun", d: "Calligraphy on canvas", c: "Canvas", p: "7,200", w: "8,000", id: "6ac6631318fb41e00e66d28b", f: "jddaloejzlpnqtp3501j" },
  kursi2: { n: "Ayatul Kursi, Abstract", d: "Contemporary abstract canvas", c: "Canvas", p: "9,000", w: "10,000", id: "6a8f6d3434d83436dfda602b", f: "p3807q9tfe4ynddmw3e5" },
  alhamd: { n: "Alhamdulillah in Green", d: "Islamic wall frame", c: "Wall decoration", p: "720", w: "1,800", id: "6ae0d41852c2c960d3a19ca3", f: "la4butmn2lcuep0sjqzj" },
};

export const WALL_FAN_KEYS = ["bismillah", "sabr", "dervish", "kalimah", "sunset", "akbar", "loh"] as const;
export const DECK_KEYS = ["kalimah", "dervish", "bismillah", "akbar", "loh", "kursi", "sunset"] as const;
export const SALON_KEYS = ["akbar", "kursi2", "loh", "alhamd", "kursi", "dervish", "multi", "kalimah", "sabr", "mashallah"] as const;
export const SALON_LIMIT = 20;

export type HomeSalonPiece = {
  id: string;
  title: string;
  category: string;
  image: string;
  hoverImage?: string;
  price: number;
  compareAt?: number;
};

export function fallbackSalonPieces(): HomeSalonPiece[] {
  return SALON_KEYS.slice(0, SALON_LIMIT).map((key) => {
    const piece = HOME_PIECES[key];
    const price = Number(piece.p.replace(/,/g, ""));
    const compareAt = piece.w ? Number(piece.w.replace(/,/g, "")) : undefined;
    return {
      id: piece.id,
      title: piece.n,
      category: piece.c,
      image: roomUrl(key, 600),
      hoverImage: hasCropReveal(key) ? artUrl(key, 500) : undefined,
      price,
      compareAt: compareAt && compareAt > price ? compareAt : undefined,
    };
  });
}

export const WALL_COLORS = [
  { name: "Olive", token: "--olive", lightOn: true },
  { name: "Sand", token: "--sand", lightOn: false },
  { name: "Ivory", token: "--cream", lightOn: false },
  { name: "Burnt orange", token: "--orange", lightOn: true },
  { name: "Ink", token: "--ink-soft", lightOn: true },
] as const;

export const FRAME_FINISHES = [
  { name: "Gold", value: "gold", swatch: "linear-gradient(135deg,#e2c997,#8c6a35)" },
  { name: "Black", value: "black", swatch: "#1c1814" },
  { name: "Wood", value: "wood", swatch: "#96673c" },
] as const;

export const GALLERIES = [
  { name: "Oil Painting", slug: "oil-painting", key: "loh", hung: true, count: 38 },
  { name: "Wall Decoration", slug: "wall-decoration", key: "alhamd", hung: false, count: 32 },
  { name: "Canvas", slug: "canvas", key: "kun", hung: false, count: 21 },
  { name: "Wall Art", slug: "wall-art", key: "sunset", hung: false, count: 8 },
] as const;

export type HomeGallery = {
  name: string;
  slug: string;
  count: number;
  image: string;
  hung: boolean;
};

export function galleryPanelUrl(url: string) {
  const marker = "/image/upload/";
  const index = url.indexOf(marker);
  if (index === -1) return url;
  const rest = url.slice(index + marker.length);
  if (rest.startsWith("w_1400,c_limit,")) return url;
  return `${url.slice(0, index + marker.length)}w_1400,c_limit,q_auto,f_auto/${rest}`;
}

export function fallbackHomeGalleries(): HomeGallery[] {
  return GALLERIES.map((gallery) => ({
    name: gallery.name,
    slug: gallery.slug,
    count: gallery.count,
    image: galleryPanelUrl(gallery.hung ? artUrl(gallery.key, 900) : roomUrl(gallery.key, 1400)),
    hung: false,
  }));
}

export function galleriesFromCategories(
  categories: { name: string; slug: string; productCount?: number; image?: string }[],
): HomeGallery[] {
  const curated = new Map<string, (typeof GALLERIES)[number]>(
    GALLERIES.map((gallery) => [gallery.slug, gallery]),
  );
  return categories.map((category) => {
    const preset = curated.get(category.slug);
    const source = preset
      ? preset.hung
        ? artUrl(preset.key, 900)
        : roomUrl(preset.key, 1400)
      : category.image || roomUrl("kun", 1400);
    return {
      name: category.name,
      slug: category.slug,
      count: category.productCount ?? 0,
      image: galleryPanelUrl(source),
      hung: false,
    };
  });
}

export const HOME_NAV = [
  { href: "/shop", label: "Shop" },
  { href: "/custom-order", label: "Custom order" },
  { href: "/categories", label: "Categories" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export const HOME_FAQS = [
  ["Can I order my own words?", "Yes. Send a verse, a name or a personal blessing. We guide you through script, composition, scale and finish."],
  ["Do you deliver outside Pakistan?", "Yes. Pieces are packed with care and shipped worldwide with tracking and full insurance."],
  ["What can I send as a reference?", "A JPG, PNG or WebP image up to 4 MB. It gives us visual context for your design."],
  ["Can I visit the atelier?", "Yes. We are in Township, Lahore. Message us on WhatsApp at 0301 9067930 before you come."],
] as const;

export function pieceHref(key: string) {
  return `/product/${HOME_PIECES[key].id}`;
}

export function roomUrl(key: string, width = 1000) {
  return `${CDN}w_${width},c_limit,q_auto,f_auto/sultani-arts/products/${HOME_PIECES[key].f}.jpg`;
}

export function artUrl(key: string, width = 900) {
  const piece = HOME_PIECES[key];
  const crop = piece.crop;
  if (!crop || crop[2] === 1) return roomUrl(key, width);
  return `${CDN}c_crop,x_${crop[0]},y_${crop[1]},w_${crop[2]},h_${crop[3]}/c_limit,w_${width},q_auto,f_auto/sultani-arts/products/${piece.f}.jpg`;
}

export function priceHtml(key: string) {
  const piece = HOME_PIECES[key];
  return piece.w ? `Rs. ${piece.p} <s>Rs. ${piece.w}</s>` : `Rs. ${piece.p}`;
}

export function hasCropReveal(key: string) {
  const crop = HOME_PIECES[key].crop;
  return Boolean(crop && crop[2] < 0.7);
}
