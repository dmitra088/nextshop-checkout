import type { Metadata } from "next";
import { requireUser } from "@dmitra088/nextshop-web-kit/auth/server";
import { getOrdersFor } from "@dmitra088/nextshop-web-kit/server/orders";
import OrderSummary from "@dmitra088/nextshop-web-kit/ui/order-summary";
import { loadCheckoutStep } from "../load-step";
import ShippingForm from "./shipping-form";

export const metadata: Metadata = { title: "Shipping · Checkout" };

export default async function ShippingPage() {
  const { user } = await requireUser("/checkout/shipping");
  const { cart, checkout } = await loadCheckoutStep("shipping");
  // Pre-fill from this checkout, else the shopper's last delivery address (their newest order, or the sample history),
  // so returning shoppers can just continue.
  const lastAddress = checkout.address ? undefined : (await getOrdersFor(user.email))[0]?.shipTo;
  const initial = checkout.address ?? { ...lastAddress, name: user.name || lastAddress?.name || "" };

  return (
    <div className="page grid max-w-[1264px] grid-cols-[minmax(0,1fr)] items-start gap-10 pt-6 pb-10 lg:grid-cols-[minmax(0,1fr)_400px]">
      <ShippingForm initial={initial} />
      <OrderSummary cart={cart} />
    </div>
  );
}
