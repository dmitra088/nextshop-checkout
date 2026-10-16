import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildCart, type CartLine } from "@dmitra088/nextshop-web-kit/commerce/cart";
import type { Address, CheckoutState } from "@dmitra088/nextshop-web-kit/commerce/checkout";
import type { Order } from "@dmitra088/nextshop-web-kit/commerce/orders";

// The Server Actions with web-kit's server-only stores, auth and next/navigation mocked: what each one reads, writes and
// where it redirects. Pure commerce code (buildCart, sameLine, paymentSummary) is the real thing.

const mocks = vi.hoisted(() => {
  class RedirectSignal extends Error {
    constructor(readonly url: string) {
      super(`NEXT_REDIRECT ${url}`);
    }
  }
  return {
    RedirectSignal,
    requireUser: vi.fn(),
    getCart: vi.fn(),
    getCartLines: vi.fn(),
    writeCartLines: vi.fn(),
    clearCart: vi.fn(),
    getCheckout: vi.fn(),
    writeCheckout: vi.fn(),
    clearCheckout: vi.fn(),
    nextPlacedOrderId: vi.fn(),
    savePlacedOrder: vi.fn(),
    getWishlistIds: vi.fn(),
    writeWishlistIds: vi.fn(),
  };
});

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new mocks.RedirectSignal(url);
  },
}));
vi.mock("@dmitra088/nextshop-web-kit/auth/server", () => ({ requireUser: mocks.requireUser }));
vi.mock("@dmitra088/nextshop-web-kit/server/cart", () => ({
  getCart: mocks.getCart,
  getCartLines: mocks.getCartLines,
  writeCartLines: mocks.writeCartLines,
  clearCart: mocks.clearCart,
}));
vi.mock("@dmitra088/nextshop-web-kit/server/checkout", () => ({
  getCheckout: mocks.getCheckout,
  writeCheckout: mocks.writeCheckout,
  clearCheckout: mocks.clearCheckout,
}));
vi.mock("@dmitra088/nextshop-web-kit/server/cookie-store", () => ({
  CookieTooLargeError: class CookieTooLargeError extends Error {
    name = "CookieTooLargeError";
  },
}));
vi.mock("@dmitra088/nextshop-web-kit/server/orders", () => ({
  nextPlacedOrderId: mocks.nextPlacedOrderId,
  savePlacedOrder: mocks.savePlacedOrder,
}));
vi.mock("@dmitra088/nextshop-web-kit/server/wishlist", () => ({
  getWishlistIds: mocks.getWishlistIds,
  writeWishlistIds: mocks.writeWishlistIds,
}));

const { placeOrder, saveForLater, savePayment, saveShipping, updateCartLine } = await import("./actions");

const ADDRESS: Address = {
  name: "Asha Rao",
  line1: "41 Residency Rd",
  city: "Mysuru",
  postcode: "570001",
  phone: "+91 98450 01234",
};
const LINES: CartLine[] = [
  { productId: "1", qty: 2, colour: "Sand" },
  { productId: "15", qty: 1 },
];
const SESSION = { user: { id: "u_a", name: "Asha Rao", email: "a@example.test" }, session: { id: "s", userId: "u_a" } };

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

/** Runs an action and returns the URL it redirected to (or undefined when it returned normally). */
async function redirectOf(run: () => Promise<unknown>) {
  try {
    await run();
    return undefined;
  } catch (error) {
    if (error instanceof mocks.RedirectSignal) return error.url;
    throw error;
  }
}

function given({ lines = LINES, checkout = {} as CheckoutState } = {}) {
  mocks.getCartLines.mockResolvedValue(lines.map((line) => ({ ...line })));
  mocks.getCart.mockResolvedValue(buildCart(lines));
  mocks.getCheckout.mockResolvedValue(checkout);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireUser.mockResolvedValue(SESSION);
  mocks.nextPlacedOrderId.mockResolvedValue("1002");
  mocks.savePlacedOrder.mockResolvedValue(true);
  mocks.writeCartLines.mockImplementation(async (lines: CartLine[]) => lines);
  mocks.writeCheckout.mockImplementation(async (state: CheckoutState) => state);
  mocks.writeWishlistIds.mockImplementation(async (ids: string[]) => ids);
  mocks.getWishlistIds.mockResolvedValue([]);
  given();
});

describe("placeOrder", () => {
  it("places the order for the session's email, clears the cart and checkout, and opens the confirmation", async () => {
    given({ checkout: { address: ADDRESS, payment: { method: "card", last4: "4242" } } });

    expect(await redirectOf(placeOrder)).toBe("/order/1002");
    expect(mocks.requireUser).toHaveBeenCalledWith("/checkout/review");
    const order: Order = mocks.savePlacedOrder.mock.calls[0][0];
    expect(order).toMatchObject({
      id: "1002",
      email: "a@example.test",
      status: "processing",
      subtotal: 514,
      tax: 41.12,
      total: 555.12,
      shipTo: ADDRESS,
      payment: "Card ending 4242",
    });
    expect(order.items).toEqual([
      { productId: "1", name: "Studio Over-Ear Monitor, matte black", colour: "Sand", qty: 2, price: 248 },
      { productId: "15", name: "Braided USB-C Cable, 2 m", qty: 1, price: 18 },
    ]);
    expect(order.placedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(mocks.clearCart).toHaveBeenCalledOnce();
    expect(mocks.clearCheckout).toHaveBeenCalledOnce();
  });

  it("sends an empty cart back to /cart and an incomplete checkout back to /checkout", async () => {
    given({ lines: [], checkout: { address: ADDRESS, payment: { method: "upi" } } });
    expect(await redirectOf(placeOrder)).toBe("/cart");
    given({ checkout: { address: ADDRESS } });
    expect(await redirectOf(placeOrder)).toBe("/checkout");
    expect(mocks.savePlacedOrder).not.toHaveBeenCalled();
  });

  it("keeps the cart and checkout when the order can't be stored", async () => {
    given({ checkout: { address: ADDRESS, payment: { method: "upi" } } });
    mocks.savePlacedOrder.mockResolvedValue(false);
    expect(await redirectOf(placeOrder)).toBe("/checkout/review?error=too-large");
    expect(mocks.clearCart).not.toHaveBeenCalled();
    expect(mocks.clearCheckout).not.toHaveBeenCalled();
  });

  it("does nothing for a signed-out request", async () => {
    mocks.requireUser.mockRejectedValue(new mocks.RedirectSignal("/login?next=%2Fcheckout%2Freview"));
    expect(await redirectOf(placeOrder)).toBe("/login?next=%2Fcheckout%2Freview");
    expect(mocks.getCart).not.toHaveBeenCalled();
    expect(mocks.savePlacedOrder).not.toHaveBeenCalled();
  });
});

describe("saveShipping", () => {
  const address = { ...ADDRESS };

  it("saves the address, keeps a chosen payment and moves on to payment", async () => {
    given({ checkout: { payment: { method: "upi" } } });
    expect(await redirectOf(() => saveShipping(null, form(address)))).toBe("/checkout/payment");
    expect(mocks.requireUser).toHaveBeenCalledWith("/checkout/shipping");
    expect(mocks.writeCheckout).toHaveBeenCalledWith({ address: ADDRESS, payment: { method: "upi" } });
  });

  it("returns the design's error with what was typed, and writes nothing", async () => {
    const result = await saveShipping(null, form({ ...address, phone: " " }));
    expect(result).toEqual({ error: "Every field is required before payment.", values: { ...address, phone: " " } });
    expect(mocks.writeCheckout).not.toHaveBeenCalled();
  });

  it("refuses a signed-out request before reading the form", async () => {
    mocks.requireUser.mockRejectedValue(new mocks.RedirectSignal("/login?next=%2Fcheckout%2Fshipping"));
    expect(await redirectOf(() => saveShipping(null, form(address)))).toBe("/login?next=%2Fcheckout%2Fshipping");
    expect(mocks.writeCheckout).not.toHaveBeenCalled();
  });
});

describe("savePayment", () => {
  it("stores the method and last four digits, then moves on to review", async () => {
    given({ checkout: { address: ADDRESS } });
    const card = form({ method: "card", cardNumber: "4242 4242 4242 4242", expiry: "12 / 30", cvc: "123" });
    expect(await redirectOf(() => savePayment(null, card))).toBe("/checkout/review");
    expect(mocks.requireUser).toHaveBeenCalledWith("/checkout/payment");
    expect(mocks.writeCheckout).toHaveBeenCalledWith({ address: ADDRESS, payment: { method: "card", last4: "4242" } });
  });

  it("sends a shopper without an address back to shipping", async () => {
    given({ checkout: {} });
    expect(await redirectOf(() => savePayment(null, form({ method: "upi" })))).toBe("/checkout/shipping");
    expect(mocks.writeCheckout).not.toHaveBeenCalled();
  });

  it("answers bad card details with an error and writes nothing", async () => {
    given({ checkout: { address: ADDRESS } });
    expect(await savePayment(null, form({ method: "card", cardNumber: "4242" }))).toEqual({
      error: "Enter a card number, expiry and CVC. Any values work — try 4242 4242 4242 4242.",
    });
    expect(mocks.writeCheckout).not.toHaveBeenCalled();
  });
});

describe("updateCartLine", () => {
  it("sets a line's quantity and removes it at 0, matching on product and colour", async () => {
    await updateCartLine(form({ productId: "1", colour: "Sand", qty: "5" }));
    expect(mocks.writeCartLines).toHaveBeenLastCalledWith([
      { productId: "1", qty: 5, colour: "Sand" },
      { productId: "15", qty: 1 },
    ]);
    await updateCartLine(form({ productId: "15", colour: "", qty: "0" }));
    expect(mocks.writeCartLines).toHaveBeenLastCalledWith([{ productId: "1", qty: 2, colour: "Sand" }]);
  });

  it("ignores a post without a quantity", async () => {
    await updateCartLine(form({ productId: "1", colour: "Sand" }));
    expect(mocks.writeCartLines).not.toHaveBeenCalled();
  });
});

describe("saveForLater", () => {
  it("moves the line to the wishlist", async () => {
    mocks.getWishlistIds.mockResolvedValue(["7"]);
    const state = await saveForLater(null, form({ productId: "15", colour: "" }));
    expect(state).toMatchObject({ text: "Moved to wishlist" });
    expect(mocks.writeWishlistIds).toHaveBeenCalledWith(["7", "15"]);
    expect(mocks.writeCartLines).toHaveBeenCalledWith([{ productId: "1", qty: 2, colour: "Sand" }]);
  });

  it("keeps the line when the wishlist is full", async () => {
    mocks.writeWishlistIds.mockImplementation(async (ids: string[]) => ids.slice(0, -1));
    const state = await saveForLater(null, form({ productId: "15", colour: "" }));
    expect(state).toMatchObject({ text: "Your wishlist is full" });
    expect(mocks.writeCartLines).not.toHaveBeenCalled();
  });

  it("ignores an unknown product", async () => {
    expect(await saveForLater(null, form({ productId: "nope" }))).toBeNull();
    expect(mocks.writeWishlistIds).not.toHaveBeenCalled();
    expect(mocks.writeCartLines).not.toHaveBeenCalled();
  });
});
