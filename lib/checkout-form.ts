// Pure parsing for the checkout forms: what the Server Actions accept and the copy they answer with. Client-safe (the
// shipping and payment forms render from SHIPPING_FIELDS and PAYMENT_OPTIONS), and unit-tested in checkout-form.test.ts.
// Form posts are client-controlled, so every value is re-checked here whatever the inputs' attributes say.

import { MAX_QTY, type CartLine } from "@dmitra088/nextshop-web-kit/commerce/cart";
import {
  isPaymentMethod,
  type Address,
  type Payment,
  type PaymentMethod,
} from "@dmitra088/nextshop-web-kit/commerce/checkout";

type AddressKey = keyof Address;

type ShippingField = {
  name: AddressKey;
  label: string;
  autoComplete: string;
  /** Kept short so the checkout and orders cookies stay well inside their byte budget. */
  maxLength: number;
  type?: "tel";
  /** Spans both columns from sm up. */
  wide?: boolean;
};

export const SHIPPING_FIELDS = [
  { name: "name", label: "Full name", autoComplete: "name", maxLength: 80, wide: true },
  { name: "line1", label: "Address", autoComplete: "street-address", maxLength: 120, wide: true },
  { name: "city", label: "City", autoComplete: "address-level2", maxLength: 60 },
  { name: "postcode", label: "Postcode", autoComplete: "postal-code", maxLength: 12 },
  { name: "phone", label: "Phone", autoComplete: "tel", maxLength: 24, type: "tel" },
] as const satisfies readonly ShippingField[];

export const PAYMENT_OPTIONS = [
  { value: "card", label: "Card", note: "Visa · Mastercard · Amex · RuPay" },
  { value: "upi", label: "UPI" },
  { value: "netbanking", label: "Net banking" },
] as const satisfies readonly { value: PaymentMethod; label: string; note?: string }[];

/** The design's copy for a shipping form with a blank field. */
export const SHIPPING_REQUIRED = "Every field is required before payment.";
/** Only reachable past the inputs' maxLength, i.e. by a hand-made request. */
export const SHIPPING_TOO_LONG = "That address is too long. Shorten it and try again.";

/** The design's copy for missing or too-short card details. Payments are simulated, so any well-formed card works. */
export const CARD_DETAILS_REQUIRED = "Enter a card number, expiry and CVC. Any values work — try 4242 4242 4242 4242.";
export const CHOOSE_METHOD = "Choose a payment method.";
export const INVALID_CARD_NUMBER = "Enter a valid card number.";
export const INVALID_EXPIRY = "Enter the expiry date as MM / YY.";
export const INVALID_CVC = "Enter the 3- or 4-digit security code.";

/** A form field as a string: missing fields and file uploads read as "". */
const field = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};

export type ShippingValues = Record<AddressKey, string>;

export type ShippingResult = { address: Address } | { error: string; values: ShippingValues };

/**
 * Reads the shipping form. On failure it returns the design's error copy plus what was typed (capped at each field's
 * maxLength), so the form can show it again.
 */
export function readShipping(formData: FormData): ShippingResult {
  const raw = Object.fromEntries(SHIPPING_FIELDS.map(({ name }) => [name, field(formData, name)])) as ShippingValues;
  const values = Object.fromEntries(
    SHIPPING_FIELDS.map(({ name, maxLength }) => [name, raw[name].slice(0, maxLength)])
  ) as ShippingValues;
  const address = Object.fromEntries(SHIPPING_FIELDS.map(({ name }) => [name, raw[name].trim()])) as Address;

  if (SHIPPING_FIELDS.some(({ name }) => !address[name])) return { error: SHIPPING_REQUIRED, values };
  if (SHIPPING_FIELDS.some(({ name, maxLength }) => address[name].length > maxLength)) {
    return { error: SHIPPING_TOO_LONG, values };
  }
  return { address };
}

export type PaymentResult = { payment: Payment } | { error: string };

const EXPIRY = /^(\d{2})\s*\/\s*(\d{2})$/;

/**
 * Reads the payment form. Card details are checked for shape only and then discarded: just the method and the last four
 * digits are kept, for the review step and the order.
 */
export function readPayment(formData: FormData): PaymentResult {
  const method = formData.get("method");
  if (!isPaymentMethod(method)) return { error: CHOOSE_METHOD };
  if (method !== "card") return { payment: { method } };

  const digits = field(formData, "cardNumber").replace(/\D/g, "");
  const expiry = field(formData, "expiry").trim();
  const cvc = field(formData, "cvc").trim();
  if (digits.length < 12 || !expiry || cvc.length < 3) return { error: CARD_DETAILS_REQUIRED };
  if (digits.length > 19) return { error: INVALID_CARD_NUMBER };
  const month = Number(EXPIRY.exec(expiry)?.[1]);
  if (!(month >= 1 && month <= 12)) return { error: INVALID_EXPIRY };
  if (!/^\d{3,4}$/.test(cvc)) return { error: INVALID_CVC };
  return { payment: { method, last4: digits.slice(-4) } };
}

/** The cart line a form posts about: its hidden productId and colour inputs. */
export function readCartTarget(formData: FormData): Omit<CartLine, "qty"> {
  const colour = field(formData, "colour");
  return colour ? { productId: field(formData, "productId"), colour } : { productId: field(formData, "productId") };
}

/**
 * The quantity a stepper or Remove button posts: 0 removes the line, anything above MAX_QTY clamps. Undefined when the
 * post carries no usable quantity, so a malformed request changes nothing rather than emptying the line.
 */
export function readQty(formData: FormData): number | undefined {
  const raw = field(formData, "qty").trim();
  if (!raw) return undefined;
  const qty = Math.floor(Number(raw));
  if (!Number.isFinite(qty)) return undefined;
  return Math.min(MAX_QTY, Math.max(0, qty));
}
