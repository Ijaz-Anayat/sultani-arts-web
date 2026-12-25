import Link from "next/link";
import { SITE_CONTACT } from "@/lib/constants";

export function HomeFooter() {
  return (
    <footer className="home-foot">
      <div className="fg">
        <h2>Come see the atelier</h2>
        <ul>
          <li>{SITE_CONTACT.locationLine}</li>
          <li>
            <a href={SITE_CONTACT.whatsappUrl}>WhatsApp {SITE_CONTACT.phoneDisplay}</a>
          </li>
          <li>
            <a href={`mailto:${SITE_CONTACT.email}`}>{SITE_CONTACT.email}</a>
          </li>
        </ul>
        <ul>
          <li>
            <Link href="/shop">Shop</Link>
          </li>
          <li>
            <Link href="/categories">Categories</Link>
          </li>
          <li>
            <Link href="/custom-order">Custom order</Link>
          </li>
        </ul>
        <ul>
          <li>
            <Link href="/about">About</Link>
          </li>
          <li>
            <Link href="/contact">Contact</Link>
          </li>
          <li>
            <a href={SITE_CONTACT.instagram} target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
