import type { ReactNode } from "react";
import StorefrontShell from "@dmitra088/nextshop-web-kit/ui/storefront-shell";

// The cart keeps the whole storefront header — the utility bar, the search header and the department row, as in the
// v2 design — because it's the last cheap moment to add another item. Only the footer narrows, to the mini footer; the
// funnel itself closes at /checkout/shipping.
export default function CartLayout({ children }: { children: ReactNode }) {
  return <StorefrontShell footer="reduced">{children}</StorefrontShell>;
}
