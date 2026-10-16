"use client";

import { usePathname } from "next/navigation";
import ZoneLink from "@dmitra088/nextshop-web-kit/ui/zone-link";

const STEPS = [
  { slug: "shipping", label: "Shipping" },
  { slug: "payment", label: "Payment" },
  { slug: "review", label: "Review" },
];

/**
 * Each step guards the ones after it, so every step before the current one is complete. Completed steps link back;
 * future steps don't — the only way forward is the step's primary button. Every step keeps its name at every width: on a
 * phone the list wraps, and the last step starts the second line with its connector, as in the design.
 */
export default function StepMeter() {
  const pathname = usePathname();
  const current = Math.max(
    0,
    STEPS.findIndex((step) => pathname === `/checkout/${step.slug}`)
  );

  return (
    <nav aria-label="Checkout progress">
      <ol className="flex flex-wrap items-center gap-3.5 text-[13.5px]">
        {STEPS.map((step, i) => {
          const done = i < current;
          const isCurrent = i === current;
          const marker = (
            <span
              aria-hidden="true"
              className={`flex size-[22px] flex-none items-center justify-center rounded-full text-[11.5px] font-semibold ${
                done || isCurrent ? "bg-ink text-on-ink" : "border-line-4 border"
              }`}
            >
              {done ? "✓" : i + 1}
            </span>
          );
          const label = <span>{step.label}</span>;

          return (
            <li key={step.slug} className="flex items-center gap-3.5">
              {i > 0 && <span aria-hidden="true" className="bg-line-3 h-px w-11" />}
              {done ? (
                <ZoneLink
                  href={`/checkout/${step.slug}`}
                  className="text-muted hover:text-ink flex items-center gap-[9px] px-0.5 py-1.5 hover:underline"
                >
                  {marker}
                  {label}
                  <span className="sr-only">(completed)</span>
                </ZoneLink>
              ) : (
                <span
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex items-center gap-[9px] px-0.5 py-1.5 ${isCurrent ? "text-ink font-semibold" : "text-subtle"}`}
                >
                  {marker}
                  {label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
