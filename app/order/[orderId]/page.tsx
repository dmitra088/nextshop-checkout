import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@dmitra088/nextshop-web-kit/auth/server";
import { getProduct } from "@dmitra088/nextshop-web-kit/commerce/catalog";
import { statusLabel } from "@dmitra088/nextshop-web-kit/commerce/orders";
import { categoryHref } from "@dmitra088/nextshop-web-kit/commerce/taxonomy";
import { getOrderFor } from "@dmitra088/nextshop-web-kit/server/orders";
import { OrderFacts, OrderItems } from "@dmitra088/nextshop-web-kit/ui/order-details";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";

type OrderPageProps = { params: Promise<{ orderId: string }> };

export async function generateMetadata({ params }: OrderPageProps): Promise<Metadata> {
  const { orderId } = await params;
  return { title: `Order ${orderId.slice(0, 24)}` };
}

/** A real page, not a one-shot success screen: it survives a refresh and a bookmark. */
export default async function OrderConfirmationPage({ params }: OrderPageProps) {
  const { orderId } = await params;
  const { user } = await requireUser(`/order/${encodeURIComponent(orderId)}`);
  // Only the signed-in shopper's own orders: placed with their email, plus the sample history every account sees.
  const order = await getOrderFor(orderId, user.email);
  if (!order) notFound();

  // "Continue shopping" returns to the category of the first thing they bought.
  const firstProduct = getProduct(order.items[0].productId);
  const continueHref = firstProduct ? categoryHref(...firstProduct.path.slice(0, 2)) : "/products";

  return (
    <div className="page motion-safe:animate-rise pt-6 pb-10">
      <p className="label-mono text-success">Order confirmed</p>
      <h1 className="mt-2.5 text-[28px] font-semibold tracking-[-0.02em] text-pretty md:text-[34px]">
        Thank you — order {order.id} is placed.
      </h1>
      <p className="text-muted mt-2 text-[14px]">
        A confirmation is on its way to {order.email}. {statusLabel(order)}.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        {/* Both go to other zones (account, storefront), so they're full page loads. */}
        <ZoneLink href={`/account/orders/${order.id}`} className="btn btn-primary">
          Track this order
        </ZoneLink>
        <ZoneLink href={continueHref} className="btn btn-secondary">
          Continue shopping
        </ZoneLink>
      </div>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-labelledby="order-items-title" className="min-w-0">
          <h2 id="order-items-title" className="mb-3 text-[16px] font-semibold">
            Items
          </h2>
          <OrderItems order={order} />
        </section>
        <OrderFacts order={order} />
      </div>
    </div>
  );
}
