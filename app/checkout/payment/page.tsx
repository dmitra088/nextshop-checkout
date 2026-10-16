import type { Metadata } from "next";
import { requireUser } from "@dmitra088/nextshop-web-kit/auth/server";
import OrderSummary from "@dmitra088/nextshop-web-kit/ui/order-summary";
import { loadCheckoutStep } from "../load-step";
import PaymentForm from "./payment-form";

export const metadata: Metadata = { title: "Payment · Checkout" };

// loadCheckoutStep sends a shopper without an address back to shipping, so this step always has one. The address
// itself is shown (with Change) on the review step, as in the v2 design.
export default async function PaymentPage() {
  await requireUser("/checkout/payment");
  const { cart, checkout } = await loadCheckoutStep("payment");

  return (
    <div className="page grid max-w-[1264px] grid-cols-[minmax(0,1fr)] items-start gap-10 pt-6 pb-10 lg:grid-cols-[minmax(0,1fr)_400px]">
      <PaymentForm initialMethod={checkout.payment?.method ?? "card"} />
      <OrderSummary cart={cart} />
    </div>
  );
}
