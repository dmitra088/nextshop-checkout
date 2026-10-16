import { createZoneProxy } from "@dmitra088/nextshop-web-kit/proxy";

// 1. /checkout-static/healthz passes. 2. Paths another app owns get a 404 "Not served by the checkout zone.".
// 3. /checkout/** and /order/** without a session cookie get a 307 to /login?next=…. /cart is public.
// This is an optimistic cookie check only: every protected page and Server Action calls requireUser() itself.
export const proxy = createZoneProxy("checkout");

// Next only reads a matcher written literally in this file. Skipped: Next internals at the root (/_next/, /__nextjs*
// dev endpoints), the favicon (the storefront ships it), this zone's own assets under /checkout-static/_next/ and the
// health route, which the gateway and Docker poll.
export const config = {
  matcher: ["/((?!_next/|__nextjs|favicon\.ico$|checkout-static/_next/|checkout-static/healthz$).*)"],
};
