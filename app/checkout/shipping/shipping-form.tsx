"use client";

import { useActionState } from "react";
import SubmitButton from "@dmitra088/nextshop-web-kit/ui/submit-button";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";
import { saveShipping, type ShippingState } from "@/lib/actions";
import { SHIPPING_FIELDS, type ShippingValues } from "@/lib/checkout-form";

export default function ShippingForm({ initial }: { initial: Partial<ShippingValues> }) {
  const [state, action] = useActionState<ShippingState, FormData>(saveShipping, null);
  // After a rejected submit React resets the form to its default values, so the defaults become what was typed.
  const values: Partial<ShippingValues> = state?.values ?? initial;

  return (
    <form action={action} className="flex min-w-0 flex-col gap-[22px]">
      <h1 className="text-[24px] font-semibold tracking-[-0.02em]">Shipping</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {SHIPPING_FIELDS.map((field) => (
          <div key={field.name} className={"wide" in field ? "min-w-0 sm:col-span-2" : "min-w-0"}>
            <label htmlFor={`ship-${field.name}`} className="field-label">
              {field.label}
            </label>
            <input
              id={`ship-${field.name}`}
              name={field.name}
              type={"type" in field ? field.type : "text"}
              autoComplete={`shipping ${field.autoComplete}`}
              defaultValue={values[field.name] ?? ""}
              maxLength={field.maxLength}
              required
              aria-invalid={state ? !values[field.name]?.trim() : undefined}
              className="input"
            />
          </div>
        ))}
      </div>
      <p className="text-muted text-[13px]">
        <strong className="text-ink font-semibold">Free delivery</strong> on every order, usually within 5 days.
      </p>
      {state?.error && (
        <p role="alert" className="bg-deal-soft text-deal rounded-md p-3 text-sm leading-normal">
          {state.error}
        </p>
      )}
      <div className="mt-1.5 flex flex-wrap items-center gap-5">
        <ZoneLink href="/cart" className="text-muted hover:text-ink text-[13.5px]">
          ← Back to cart
        </ZoneLink>
        <SubmitButton pendingLabel="Saving…" className="btn btn-primary ml-auto h-[50px] px-8">
          Continue to payment
        </SubmitButton>
      </div>
    </form>
  );
}
