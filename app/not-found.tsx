import type { Metadata } from "next";
import NotFoundContent from "@dmitra088/nextshop-web-kit/ui/not-found-content";

export const metadata: Metadata = { title: "Not found" };

// Unmatched URLs under this zone's prefixes (/cart/x, /checkout/x, /order) render here, inside the root layout only, so
// the standalone variant brings its own <main>, logo and theme toggle. Anything outside the prefixes never reaches Next:
// the gateway sends it to the storefront, and on this port the proxy answers "Not served by the checkout zone.".
export default function NotFound() {
  return <NotFoundContent standalone />;
}
