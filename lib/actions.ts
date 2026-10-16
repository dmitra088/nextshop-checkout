"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@dmitra088/nextshop-web-kit/auth/server";
import { sameLine } from "@dmitra088/nextshop-web-kit/commerce/cart";
import { getProduct } from "@dmitra088/nextshop-web-kit/commerce/catalog";
import { paymentSummary } from "@dmitra088/nextshop-web-kit/commerce/checkout";
import { addDays } from "@dmitra088/nextshop-web-kit/commerce/format";
import type { Order } from "@dmitra088/nextshop-web-kit/commerce/orders";
import { clearCart, getCart, getCartLines, writeCartLines } from "@dmitra088/nextshop-web-kit/server/cart";
import { clearCheckout, getCheckout, writeCheckout } from "@dmitra088/nextshop-web-kit/server/checkout";
import { CookieTooLargeError } from "@dmitra088/nextshop-web-kit/server/cookie-store";
import { nextPlacedOrderId, savePlacedOrder } from "@dmitra088/nextshop-web-kit/server/orders";
import { getWishlistIds, writeWishlistIds } from "@dmitra088/nextshop-web-kit/server/wishlist";
import {
  readCartTarget,
  readPayment,
  readQty,
  readShipping,
  SHIPPING_TOO_LONG,
  type ShippingValues,
} from "./checkout-form";

// Server Actions are public POST endpoints, reachable without the page or the proxy, so each one validates its input
// and the protected ones call requireUser() themselves. Writing a cookie here makes Next re-render the current route,
// so the cart and step pages update without any revalidation call.

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

const isCookieTooLarge = (error: unknown) =>
  error instanceof CookieTooLargeError || (error instanceof Error && error.name === "CookieTooLargeError");

// ── Cart (public: /cart works signed out) ───────────────────────────────────────

/** Sets a cart line's quantity from the stepper; Remove (and − at 1) posts 0, which drops the line. */
export async function updateCartLine(formData: FormData) {
  const qty = readQty(formData);
  if (qty === undefined) return;

  const target = readCartTarget(formData);
  const lines = await getCartLines();
  await writeCartLines(
    qty > 0
      ? lines.map((line) => (sameLine(line, target) ? { ...line, qty } : line))
      : lines.filter((line) => !sameLine(line, target))
  );
}

export type SaveForLaterState = { text: string; at: number } | null;

/**
 * The design's "Save for later": moves a cart line to the wishlist and confirms with a toast. The wishlist is written
 * first, so a full wishlist leaves the line in the cart instead of losing it.
 */
export async function saveForLater(state: SaveForLaterState, formData: FormData): Promise<SaveForLaterState> {
  const target = readCartTarget(formData);
  const product = getProduct(target.productId);
  if (!product) return state;

  const ids = await getWishlistIds();
  if (!ids.includes(product.id)) {
    const stored = await writeWishlistIds([...ids, product.id]);
    if (!stored.includes(product.id)) return { text: "Your wishlist is full", at: Date.now() };
  }

  const lines = await getCartLines();
  await writeCartLines(lines.filter((line) => !sameLine(line, target)));
  return { text: "Moved to wishlist", at: Date.now() };
}

// ── Checkout steps (signed in) ──────────────────────────────────────────────────

export type ShippingState = { error: string; values: ShippingValues } | null;

export async function saveShipping(_state: ShippingState, formData: FormData): Promise<ShippingState> {
  await requireUser("/checkout/shipping");
  const result = readShipping(formData);
  if ("error" in result) return result;

  try {
    // Keeps a payment already chosen: changing the address from review doesn't send the shopper through payment again.
    await writeCheckout({ ...(await getCheckout()), address: result.address });
  } catch (error) {
    if (!isCookieTooLarge(error)) throw error;
    return { error: SHIPPING_TOO_LONG, values: result.address };
  }
  redirect("/checkout/payment");
}

export type PaymentState = { error: string } | null;

export async function savePayment(_state: PaymentState, formData: FormData): Promise<PaymentState> {
  await requireUser("/checkout/payment");
  const result = readPayment(formData);
  if ("error" in result) return result;

  const checkout = await getCheckout();
  if (!checkout.address) redirect("/checkout/shipping");
  await writeCheckout({ ...checkout, payment: result.payment });
  redirect("/checkout/review");
}

/**
 * Turns the cart and checkout progress into an order for the signed-in shopper (the session's email, never a form
 * value), stores it, empties the cart, forgets checkout progress and opens the confirmation page.
 */
export async function placeOrder() {
  const { user } = await requireUser("/checkout/review");
  const [cart, { address, payment }] = await Promise.all([getCart(), getCheckout()]);
  if (!cart.lines.length) redirect("/cart");
  if (!address || !payment) redirect("/checkout");

  const now = new Date();
  const order: Order = {
    id: await nextPlacedOrderId(),
    email: user.email,
    placedAt: isoDate(now),
    status: "processing",
    deliveryDate: isoDate(addDays(now, 5)),
    items: cart.lines.map(({ product, colour, qty }) => ({
      productId: product.id,
      name: product.name,
      ...(colour ? { colour } : {}),
      qty,
      price: product.price,
    })),
    subtotal: cart.subtotal,
    tax: cart.tax,
    total: cart.total,
    shipTo: address,
    payment: paymentSummary(payment),
  };

  // Orders live in a cookie until the order service exists; one with dozens of lines can't fit, so nothing is charged
  // or cleared and the review page says why.
  if (!(await savePlacedOrder(order))) redirect("/checkout/review?error=too-large");

  await Promise.all([clearCart(), clearCheckout()]);
  redirect(`/order/${order.id}`);
}
