import type { Metadata } from "next";
import { MAX_QTY } from "@dmitra088/nextshop-web-kit/commerce/cart";
import { shortName } from "@dmitra088/nextshop-web-kit/commerce/catalog";
import { formatPrice } from "@dmitra088/nextshop-web-kit/commerce/format";
import { getCart } from "@dmitra088/nextshop-web-kit/server/cart";
import { getShellData } from "@dmitra088/nextshop-web-kit/server/shell";
import Breadcrumbs from "@dmitra088/nextshop-web-kit/ui/breadcrumbs";
import DepartmentTiles from "@dmitra088/nextshop-web-kit/ui/department-tiles";
import { Totals } from "@dmitra088/nextshop-web-kit/ui/order-summary";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import { loginHref } from "@dmitra088/nextshop-web-kit/zones";
import { SaveForLaterButton, SaveForLaterProvider } from "@/components/cart/save-for-later";
import { updateCartLine } from "@/lib/actions";

export const metadata: Metadata = { title: "Cart" };

// 42px: the design's 40px-high stepper plus its 1px border (it sizes the content box), so each button is 40px.
const stepper = "flex h-[42px] items-center rounded border border-line-3";
const stepperButton =
  "h-full cursor-pointer px-3 text-[16px] text-muted hover:text-ink disabled:cursor-default disabled:text-faint";
const lineAction = "text-muted hover:text-ink cursor-pointer text-[13px] underline";

// Public: the cart works signed out. The session comes from the shell's cached read, which treats an auth-service outage
// as signed out instead of failing the page.
export default async function CartPage() {
  const [cart, { session }] = await Promise.all([getCart(), getShellData()]);

  return (
    <div className="page pt-6 pb-10">
      <Breadcrumbs current="Cart" />
      <h1 className="mb-6 text-[28px] font-semibold tracking-[-0.02em]">Cart</h1>

      <SaveForLaterProvider>
        {cart.lines.length === 0 ? (
          // Never a dead end: an empty cart points back to departments and the wishlist.
          <div className="flex flex-col gap-8">
            <div>
              <p className="font-semibold">Your cart is empty.</p>
              <p className="text-muted mt-1 text-sm leading-[1.6]">
                Pick up where you left off in your{" "}
                <ZoneLink href="/account/wishlist" className="text-accent hover:text-accent-strong underline">
                  wishlist
                </ZoneLink>
                , or start from a department.
              </p>
            </div>
            <DepartmentTiles />
          </div>
        ) : (
          // minmax(0,1fr) lets the single mobile column shrink below a cart line's min-content, so 320px screens don't
          // scroll.
          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-[minmax(0,1fr)_400px]">
            <ul className="divide-line-1 border-line-1 min-w-0 divide-y border-y">
              {cart.lines.map((line) => (
                <li key={`${line.productId}-${line.colour ?? ""}`} className="flex gap-4 py-5">
                  <span aria-hidden="true" className="stripes size-20 flex-none rounded-[5px] md:size-24" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <ZoneLink href={`/products/${line.productId}`} className="text-[15px] font-medium hover:underline">
                      {line.product.name}
                    </ZoneLink>
                    <p className="text-muted text-[13px]">
                      {[line.colour, `${formatPrice(line.product.price)} each`].filter(Boolean).join(" · ")}
                    </p>
                    <form action={updateCartLine} className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <input type="hidden" name="productId" value={line.productId} />
                      <input type="hidden" name="colour" value={line.colour ?? ""} />
                      <div role="group" aria-label={`Quantity of ${shortName(line.product)}`} className={stepper}>
                        <button name="qty" value={line.qty - 1} aria-label="Decrease quantity" className={stepperButton}>
                          −
                        </button>
                        <span className="min-w-6 text-center text-[14px] font-semibold">{line.qty}</span>
                        <button
                          name="qty"
                          value={line.qty + 1}
                          disabled={line.qty >= MAX_QTY}
                          aria-label="Increase quantity"
                          className={stepperButton}
                        >
                          +
                        </button>
                      </div>
                      <SaveForLaterButton productName={shortName(line.product)} />
                      <button name="qty" value="0" className={lineAction}>
                        Remove<span className="sr-only">, {shortName(line.product)}</span>
                      </button>
                    </form>
                  </div>
                  <p className="text-[15px] font-semibold">{formatPrice(line.lineTotal)}</p>
                </li>
              ))}
            </ul>

            <aside
              aria-labelledby="cart-summary-title"
              className="border-line-2 bg-panel flex min-w-0 flex-col gap-4 rounded-md border p-[22px]"
            >
              <h2 id="cart-summary-title" className="text-[16px] font-semibold">
                Summary · {cart.count} {cart.count === 1 ? "item" : "items"}
              </h2>
              <Totals subtotal={cart.subtotal} tax={cart.tax} total={cart.total} />
              {/* /checkout resumes at the first incomplete step. Signed out, the button goes straight to sign-in (a
                  full page load into the storefront zone), which brings the shopper back to /checkout. */}
              <ZoneLink href={session ? "/checkout" : loginHref("/checkout")} className="btn btn-primary w-full">
                Checkoutt
              </ZoneLink>
              {!session && (
                <p className="text-subtle text-center text-[12.5px]">
                  You&apos;ll sign in or create an account before paying.
                </p>
              )}
            </aside>
          </div>
        )}
      </SaveForLaterProvider>
    </div>
  );
}
