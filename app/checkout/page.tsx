import { redirect } from "next/navigation";
import { requireUser } from "@dmitra088/nextshop-web-kit/auth/server";
import { firstIncompleteStep } from "@dmitra088/nextshop-web-kit/commerce/checkout";
import { getCart } from "@dmitra088/nextshop-web-kit/server/cart";
import { getCheckout } from "@dmitra088/nextshop-web-kit/server/checkout";

/**
 * /checkout has no UI of its own: it resumes at the first incomplete step, so an abandoned checkout picks up again. It's
 * also where sign-in returns a shopper who pressed Checkout while signed out.
 */
export default async function CheckoutPage() {
  await requireUser("/checkout");
  const [cart, checkout] = await Promise.all([getCart(), getCheckout()]);
  redirect(cart.lines.length ? firstIncompleteStep(checkout) : "/cart");
}
