import type { ReactNode } from "react";
import StorefrontShell from "@dmitra088/nextshop-web-kit/ui/storefront-shell";

// Confirmation reopens everything: once the order is placed the funnel's constraint is gone, and this is the
// highest-intent re-entry point in the store.
export default function OrderLayout({ children }: { children: ReactNode }) {
  return <StorefrontShell>{children}</StorefrontShell>;
}
