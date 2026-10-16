import "server-only";
import { redirect } from "next/navigation";
import { requireUser } from "@dmitra088/nextshop-web-kit/auth/server";
import { CHECKOUT_STEPS, firstIncompleteStep, type CheckoutStep } from "@dmitra088/nextshop-web-kit/commerce/checkout";
import { getCart } from "@dmitra088/nextshop-web-kit/server/cart";
import { getCheckout } from "@dmitra088/nextshop-web-kit/server/checkout";

/**
 * Loads what a checkout step needs. Each step has a real URL, so the back button works and steps are analytically
 * distinct — which means a shopper can also land on a step whose earlier steps aren't done. Those go back, and an empty
 * cart goes to /cart. The page has already called requireUser(); this repeats it (one cached session read) so the loader
 * is safe on its own.
 */
export async function loadCheckoutStep(step: "shipping" | "payment" | "review") {
  const path: CheckoutStep = `/checkout/${step}`;
  const session = await requireUser(path);
  const [cart, checkout] = await Promise.all([getCart(), getCheckout()]);
  if (!cart.lines.length) redirect("/cart");

  const resumeAt = firstIncompleteStep(checkout);
  if (CHECKOUT_STEPS.indexOf(path) > CHECKOUT_STEPS.indexOf(resumeAt)) redirect(resumeAt);

  return { session, cart, checkout };
}
