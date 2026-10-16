"use client";

import { useActionState, useState } from "react";
import type { PaymentMethod } from "@dmitra088/nextshop-web-kit/commerce/checkout";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import { savePayment, type PaymentState } from "@/lib/actions";
import { PAYMENT_OPTIONS } from "@/lib/checkout-form";

// A native radio drawn as the design's dot: a 1.5px ring, filled to a 5px ink ring when chosen.
const radio =
  "size-[17px] flex-none cursor-pointer appearance-none rounded-full border-[1.5px] border-line-4 checked:border-[5px] checked:border-ink";

export default function PaymentForm({ initialMethod }: { initialMethod: PaymentMethod }) {
  const [state, action, pending] = useActionState<PaymentState, FormData>(savePayment, null);
  const [method, setMethod] = useState<PaymentMethod>(initialMethod);

  return (
    <form action={action} className="flex min-w-0 flex-col gap-[22px]">
      <h1 className="text-[24px] font-semibold tracking-[-0.02em]">Payment</h1>
      <fieldset className="flex flex-col gap-2.5">
        <legend className="sr-only">Payment method</legend>
        {PAYMENT_OPTIONS.map((option) => {
          const selected = method === option.value;
          return (
            <div key={option.value}>
              <label
                className={`bg-card hover:border-ink flex min-h-14 cursor-pointer items-center gap-3 rounded-[5px] px-[18px] py-4 text-[14px] ${
                  selected ? "border-ink text-ink border-[1.5px] font-medium" : "border-line-2 text-muted border"
                }`}
              >
                <input
                  type="radio"
                  name="method"
                  value={option.value}
                  checked={selected}
                  onChange={() => setMethod(option.value)}
                  className={radio}
                />
                {option.label}
                {"note" in option && <span className="text-subtle ml-auto text-[12px] font-normal">{option.note}</span>}
              </label>

              {option.value === "card" && selected && (
                <div className="grid grid-cols-2 gap-3 pt-3 pb-2 pl-[30px]">
                  <div className="col-span-2">
                    <label htmlFor="card-number" className="field-label">
                      Card number
                    </label>
                    <input
                      id="card-number"
                      name="cardNumber"
                      inputMode="numeric"
                      autoComplete="cc-number"
                      placeholder="1234 5678 9012 3456"
                      maxLength={23}
                      required
                      className="input font-mono"
                    />
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="card-expiry" className="field-label">
                      Expiry
                    </label>
                    <input
                      id="card-expiry"
                      name="expiry"
                      autoComplete="cc-exp"
                      placeholder="MM / YY"
                      maxLength={7}
                      required
                      className="input font-mono"
                    />
                  </div>
                  <div className="min-w-0">
                    <label htmlFor="card-cvc" className="field-label">
                      CVC
                    </label>
                    <input
                      id="card-cvc"
                      name="cvc"
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      placeholder="•••"
                      maxLength={4}
                      required
                      className="input font-mono"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </fieldset>

      {state?.error && (
        <p role="alert" className="bg-deal-soft text-deal rounded-md p-3 text-sm leading-normal">
          {state.error}
        </p>
      )}

      <div className="mt-1.5 flex flex-wrap items-center gap-5">
        <ZoneLink href="/checkout/shipping" className="text-muted hover:text-ink text-[13.5px]">
          ← Back to shipping
        </ZoneLink>
        <button type="submit" disabled={pending} className="btn btn-primary ml-auto h-[50px] px-8 disabled:opacity-70">
          {pending ? "Saving…" : "Review order"}
        </button>
      </div>
    </form>
  );
}
