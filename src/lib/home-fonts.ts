import localFont from "next/font/local";

export const figtree = localFont({
  src: "../fonts/figtree-latin.woff2",
  weight: "400 700",
  variable: "--font-figtree",
  display: "swap",
});

export const bricolage = localFont({
  src: "../fonts/bricolage-grotesque-latin.woff2",
  weight: "400 700",
  variable: "--font-bricolage",
  display: "swap",
});

export const gloock = localFont({
  src: "../fonts/gloock-latin.woff2",
  weight: "400",
  variable: "--font-gloock",
  display: "swap",
});

export const marcellus = localFont({
  src: "../fonts/marcellus-latin.woff2",
  weight: "400",
  variable: "--font-marcellus",
  display: "swap",
});

export const homeFontClassName = [
  figtree.variable,
  bricolage.variable,
  gloock.variable,
  marcellus.variable,
  figtree.className,
].join(" ");
