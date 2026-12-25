"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, ShoppingBag, UserRound, X } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { useStore } from "@/components/store-provider";
import { isAdminSession } from "@/lib/auth-utils";
import { formatPrice } from "@/lib/pricing";
import { navLinks } from "@/lib/data";

function navLinkIsActive(href: string, pathname: string) {
  if (href === "/") return pathname === "/";
  if (href === "/shop") {
    return pathname === "/shop" || pathname.startsWith("/product/");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar() {
  const pathname = usePathname();
  const { cart, cartCount, cartOpen, setCartOpen, removeFromCart } = useStore();
  const { data: session, status } = useSession();
  const isAdmin = status === "authenticated" && isAdminSession(session);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    document.body.style.overflow = menuOpen || cartOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen, cartOpen]);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 961px)");
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };
    media.addEventListener("change", closeOnDesktop);
    return () => media.removeEventListener("change", closeOnDesktop);
  }, []);

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <>
      <header className={`sf-top${menuOpen ? " is-open" : ""}`}>
        <Link href="/" className="sf-lg" aria-label="Sultani Arts, home">
          <span>
            <Image
              src="/logo.png"
              alt="Sultani Arts"
              width={50}
              height={54}
              priority
            />
          </span>
        </Link>

        <nav aria-label="Main">
          {navLinks.map((link) => {
            const active = navLinkIsActive(link.href, pathname);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={active ? "is-active" : undefined}
                aria-current={active ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="sf-tools">
          <button
            type="button"
            onClick={() => setSearchOpen((open) => !open)}
            aria-label="Search"
          >
            <Search size={18} strokeWidth={1.5} />
          </button>
          <Link
            href={isAdmin ? "/admin/dashboard" : "/admin/login"}
            className="sf-account"
            aria-label={isAdmin ? "Admin dashboard" : "Studio login"}
            title={isAdmin ? "Admin dashboard" : "Studio login"}
          >
            <UserRound size={18} strokeWidth={1.5} />
          </Link>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="sf-cart"
            aria-label="Cart"
          >
            <ShoppingBag size={18} strokeWidth={1.5} />
            {cartCount > 0 ? <em>{cartCount}</em> : null}
          </button>
        </div>

        <button
          type="button"
          className="sf-menu-btn"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? "Close" : "Menu"}
        </button>
      </header>

      <div className={`sf-menu${menuOpen ? " is-open" : ""}`} inert={!menuOpen}>
        {navLinks.map((link) => {
          const active = navLinkIsActive(link.href, pathname);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={active ? "is-active" : undefined}
              aria-current={active ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {link.label}
            </Link>
          );
        })}
        {isAdmin ? (
          <>
            <Link href="/admin/dashboard" onClick={() => setMenuOpen(false)}>
              Dashboard
            </Link>
            <button type="button" onClick={() => signOut({ callbackUrl: "/" })}>
              Logout
            </button>
          </>
        ) : (
          <Link href="/admin/login" onClick={() => setMenuOpen(false)}>
            Studio login
          </Link>
        )}
      </div>

      <div
        className={`sf-search${searchOpen ? " is-open" : ""}`}
        hidden={!searchOpen}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setSearchOpen(false);
          }}
        >
          <Search size={16} strokeWidth={1.5} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search the collection…"
            aria-label="Search the collection"
          />
          <button type="button" onClick={() => setSearchOpen(false)} aria-label="Close search">
            <X size={16} />
          </button>
        </form>
      </div>

      <div
        className={`sf-cart-mask${cartOpen ? " is-open" : ""}`}
        onClick={() => setCartOpen(false)}
      />
      <aside className={`sf-cart-drawer${cartOpen ? " is-open" : ""}`}>
        <div className="sf-cart-head">
          <h2>Your collection</h2>
          <button type="button" onClick={() => setCartOpen(false)} aria-label="Close cart">
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>
        <div className="sf-cart-body">
          {cart.length === 0 ? (
            <p>Your cart is waiting for a first piece.</p>
          ) : (
            <ul>
              {cart.map((item) => (
                <li key={`${item.productId}-${item.size}-${item.frameId ?? "none"}`}>
                  <div className="sf-cart-thumb">
                    <Image src={item.image} alt={item.title} fill className="object-cover" sizes="64px" />
                  </div>
                  <div>
                    <p className="sf-cart-title">{item.title}</p>
                    <p className="sf-cart-meta">
                      {item.size}
                      {item.frameColor ? ` · ${item.frameColor} frame` : ""} · Qty {item.quantity} ·{" "}
                      {item.originalPrice && item.originalPrice > item.price ? (
                        <>
                          {formatPrice(item.price)}{" "}
                          <span className="line-through">{formatPrice(item.originalPrice)}</span>
                        </>
                      ) : (
                        formatPrice(item.price)
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.size, item.frameId)}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        {cart.length > 0 ? (
          <div className="sf-cart-foot">
            <div>
              <span>Subtotal</span>
              <span>{formatPrice(total)}</span>
            </div>
            <Link href="/checkout" className="sf-btn" onClick={() => setCartOpen(false)}>
              Checkout
            </Link>
          </div>
        ) : null}
      </aside>
    </>
  );
}
