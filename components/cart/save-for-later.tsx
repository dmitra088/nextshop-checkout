"use client";

import { createContext, useActionState, useContext, type ReactNode } from "react";
import Toast from "@dmitra088/nextshop-web-kit/ui/toast";
import { saveForLater, type SaveForLaterState } from "@/lib/actions";

const SaveForLaterContext = createContext<((formData: FormData) => void) | null>(null);

/**
 * Holds the "Save for later" action for the whole cart, so its toast outlives the line it removed (and survives the
 * cart becoming empty). The lines stay Server Components; only the button inside each line's form reads this context.
 */
export function SaveForLaterProvider({ children }: { children: ReactNode }) {
  const [state, action] = useActionState<SaveForLaterState, FormData>(saveForLater, null);

  return (
    <SaveForLaterContext value={action}>
      {children}
      {state && <Toast key={state.at} text={state.text} ctaLabel="View wishlist" ctaHref="/account/wishlist" />}
    </SaveForLaterContext>
  );
}

/** Submits its cart line's form (the hidden productId and colour) to saveForLater instead of updateCartLine. */
export function SaveForLaterButton({ productName }: { productName: string }) {
  const action = useContext(SaveForLaterContext);
  if (!action) return null;

  return (
    <button formAction={action} className="text-muted hover:text-ink cursor-pointer text-[13px] underline">
      Save for later<span className="sr-only">, {productName}</span>
    </button>
  );
}
