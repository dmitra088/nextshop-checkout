import { describe, expect, it } from "vitest";
import {
  CARD_DETAILS_REQUIRED,
  CHOOSE_METHOD,
  INVALID_CARD_NUMBER,
  INVALID_CVC,
  INVALID_EXPIRY,
  readCartTarget,
  readPayment,
  readQty,
  readShipping,
  SHIPPING_FIELDS,
  SHIPPING_REQUIRED,
  SHIPPING_TOO_LONG,
} from "./checkout-form";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};

const ADDRESS = {
  name: "Priya Nair",
  line1: "41 Residency Rd",
  city: "Bengaluru",
  postcode: "560025",
  phone: "+91 98450 01234",
};

describe("readShipping", () => {
  it("accepts a complete address and trims it", () => {
    expect(readShipping(form({ ...ADDRESS, name: "  Priya Nair  " }))).toEqual({ address: ADDRESS });
  });

  it("asks for every field when one is missing or blank, keeping what was typed", () => {
    const result = readShipping(form({ ...ADDRESS, city: "   " }));
    expect(result).toEqual({ error: SHIPPING_REQUIRED, values: { ...ADDRESS, city: "   " } });
    expect(readShipping(form({}))).toMatchObject({ error: SHIPPING_REQUIRED });
  });

  it("refuses values past the inputs' maxLength and caps what it echoes back", () => {
    const longName = "x".repeat(500);
    const result = readShipping(form({ ...ADDRESS, name: longName }));
    expect(result).toEqual({ error: SHIPPING_TOO_LONG, values: { ...ADDRESS, name: "x".repeat(80) } });
  });

  it("keeps every field's maxLength small enough for the cookie budget", () => {
    const total = SHIPPING_FIELDS.reduce((sum, field) => sum + field.maxLength, 0);
    // Worst case every character is a 3-byte UTF-8 sequence, percent-encoded to 9 bytes; the cookie limit is 3800.
    expect(total * 9).toBeLessThan(3000);
  });
});

describe("readPayment", () => {
  const card = { method: "card", cardNumber: "4242 4242 4242 4242", expiry: "12 / 30", cvc: "123" };

  it("keeps only the method and the last four digits of a card", () => {
    expect(readPayment(form(card))).toEqual({ payment: { method: "card", last4: "4242" } });
    expect(readPayment(form({ ...card, cardNumber: "5555-5555-5555-4444", expiry: "01/27" }))).toEqual({
      payment: { method: "card", last4: "4444" },
    });
  });

  it("needs no card details for UPI or net banking", () => {
    expect(readPayment(form({ method: "upi" }))).toEqual({ payment: { method: "upi" } });
    expect(readPayment(form({ method: "netbanking", cardNumber: "junk" }))).toEqual({
      payment: { method: "netbanking" },
    });
  });

  it("rejects an unknown or missing method", () => {
    expect(readPayment(form({ method: "cash" }))).toEqual({ error: CHOOSE_METHOD });
    expect(readPayment(form({}))).toEqual({ error: CHOOSE_METHOD });
  });

  it("uses the design's copy when card details are missing or too short", () => {
    expect(readPayment(form({ method: "card" }))).toEqual({ error: CARD_DETAILS_REQUIRED });
    expect(readPayment(form({ ...card, cardNumber: "4242" }))).toEqual({ error: CARD_DETAILS_REQUIRED });
    expect(readPayment(form({ ...card, expiry: " " }))).toEqual({ error: CARD_DETAILS_REQUIRED });
    expect(readPayment(form({ ...card, cvc: "12" }))).toEqual({ error: CARD_DETAILS_REQUIRED });
  });

  it("explains malformed card details", () => {
    expect(readPayment(form({ ...card, cardNumber: "4".repeat(20) }))).toEqual({ error: INVALID_CARD_NUMBER });
    expect(readPayment(form({ ...card, expiry: "1230" }))).toEqual({ error: INVALID_EXPIRY });
    expect(readPayment(form({ ...card, expiry: "13 / 30" }))).toEqual({ error: INVALID_EXPIRY });
    expect(readPayment(form({ ...card, cvc: "12a" }))).toEqual({ error: INVALID_CVC });
  });
});

describe("cart line posts", () => {
  it("reads the line's product and colour, leaving colour out when blank", () => {
    expect(readCartTarget(form({ productId: "1", colour: "Sand" }))).toEqual({ productId: "1", colour: "Sand" });
    expect(readCartTarget(form({ productId: "15", colour: "" }))).toEqual({ productId: "15" });
  });

  it("clamps quantities and ignores a post without one", () => {
    expect(readQty(form({ qty: "3" }))).toBe(3);
    expect(readQty(form({ qty: "0" }))).toBe(0);
    expect(readQty(form({ qty: "-4" }))).toBe(0);
    expect(readQty(form({ qty: "99" }))).toBe(10);
    expect(readQty(form({ qty: "2.7" }))).toBe(2);
    expect(readQty(form({}))).toBeUndefined();
    expect(readQty(form({ qty: "abc" }))).toBeUndefined();
  });
});
