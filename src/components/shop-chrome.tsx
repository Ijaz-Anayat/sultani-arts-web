"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { homeFontClassName } from "@/lib/home-fonts";

export function ShopChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return <>{children}</>;
}

export function StorefrontShell({ children }: { children: ReactNode }) {
  return (
    <div className={`storefront flex min-h-0 flex-1 flex-col ${homeFontClassName}`}>
      {children}
    </div>
  );
}
