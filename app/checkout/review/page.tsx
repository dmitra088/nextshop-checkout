import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireUser } from "@dmitra088/nextshop-web-kit/auth/server";
import { formatAddress, paymentSummary } from "@dmitra088/nextshop-web-kit/commerce/checkout";
import { addDays, formatPrice, formatWeekdayDate } from "@dmitra088/nextshop-web-kit/commerce/format";
import OrderSummary from "@dmitra088/nextshop-web-kit/ui/order-summary";
import SubmitButton from "@dmitra088/nextshop-web-kit/ui/submit-button";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import { placeOrder } from "@/lib/actions";
import { loadCheckoutStep } from "../load-step";

export const metadata: Metadata = { title: "Review · Checkout" };

type ReviewPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ReviewPage({ searchParams }: ReviewPageProps) {
  await requireUser("/checkout/review");
  const [{ cart, checkout }, { error }] = await Promise.all([loadCheckoutStep("review"), searchParams]);
  const { address, payment } = checkout;
  if (!address || !payment) redirect("/checkout");

  const rows = [
    { label: "Ship to", value: `${address.name} · ${formatAddress(address)}`, href: "/checkout/shipping" },
    { label: "Payment", value: paymentSummary(payment), href: "/checkout/payment" },
    { label: "Delivery", value: `Free · arrives by ${formatWeekdayDate(addDays(new Date(), 5).toISOString())}` },
  ];

  return (
    <div className="page grid max-w-[1264px] grid-cols-[minmax(0,1fr)] items-start gap-10 pt-6 pb-10 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="flex min-w-0 flex-col gap-[22px]">
        <h1 className="text-[24px] font-semibold tracking-[-0.02em]">Review your order</h1>
        <dl className="divide-line-1 border-line-2 divide-y rounded-[5px] border">
          {rows.map((row) => (
            <div key={row.label} className="flex items-start gap-4 px-[18px] py-4 text-[13.5px] leading-normal">
              <dt className="w-20 flex-none font-semibold">{row.label}</dt>
              <dd className="text-muted flex flex-1 flex-wrap gap-x-4 gap-y-1">
                {row.value}
                {row.href && (
                  <ZoneLink href={row.href} className="text-accent hover:text-accent-strong ml-auto underline">
                    Change<span className="sr-only"> {row.label.toLowerCase()}</span>
                  </ZoneLink>
                )}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-muted text-[13px]">Anything you order can be returned free within 30 days.</p>
        {error === "too-large" && (
          <p role="alert" className="bg-deal-soft text-deal rounded-md p-3 text-sm leading-normal">
            This order has too many items to place in one go. Remove a few from your cart and try again.
          </p>
        )}
        <form action={placeOrder} className="mt-1.5 flex flex-wrap items-center gap-5">
          <ZoneLink href="/checkout/payment" className="text-muted hover:text-ink text-[13.5px]">
            ← Back to payment
          </ZoneLink>
          <SubmitButton pendingLabel="Placing order…" className="btn btn-primary ml-auto h-[50px] px-8">
            Place order · {formatPrice(cart.total)}
          </SubmitButton>
        </form>
      </div>
      <OrderSummary cart={cart} />
    </div>
  );
}
