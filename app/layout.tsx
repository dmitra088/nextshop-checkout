import type { Metadata } from "next";
import type { ReactNode } from "react";
import RootDocument from "@dmitra088/nextshop-web-kit/ui/root-document";
import { fontVariables } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { template: "%s | NextShop", default: "NextShop" },
  description: "Twelve departments, 5,000+ products, free 30-day returns on everything.",
};

// <html>, the theme script and the skip link come from web-kit, so every zone's document is identical. Each route group
// below picks its own chrome: the storefront shell for /cart and /order, the stripped checkout header for /checkout.
export default function RootLayout({ children }: { children: ReactNode }) {
  return <RootDocument fontClassName={fontVariables}>{children}</RootDocument>;
}
