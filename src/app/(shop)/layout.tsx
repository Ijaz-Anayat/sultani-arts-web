import type { ReactNode } from "react";
import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import { PageViewTracker } from "@/components/page-view-tracker";
import { ShopChrome, StorefrontShell } from "@/components/shop-chrome";
import "@/styles/storefront.css";

/** Storefront pages can be cached; catalog queries also use tagged ISR (60s). */
export const revalidate = 60;

export default function ShopLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PageViewTracker />
      <StorefrontShell>
        <Navbar />
        {children}
        <ShopChrome>
          <Footer />
        </ShopChrome>
      </StorefrontShell>
    </>
  );
}
