import type { ReactNode } from "react";
import SessionKeepAlive from "@dmitra088/nextshop-web-kit/ui/session-keepalive";
import SiteFooter from "@dmitra088/nextshop-web-kit/ui/site-footer";
import CheckoutHeader from "@/components/checkout/checkout-header";

// Zone 3 · Purchase. Navigation is stripped so the only forward path is each step's primary button: no tab bar, no
// search, the mini footer. Every step page is signed in (requireUser), and server reads never refresh the session, so
// the browser keeps it alive while the shopper fills in the forms.
export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <CheckoutHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter variant="reduced" />
      <SessionKeepAlive />
    </>
  );
}
