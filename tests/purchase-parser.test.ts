import { describe, expect, it } from "vitest";
import { guessCategory } from "@/app/lib/utils/category-guess";
import { parsePurchase, todayIn, toStoreKey } from "@/app/lib/utils/purchase-parser";

describe("parsePurchase", () => {
  it("reads Apple Wallet notifications", () => {
    expect(parsePurchase("Starbucks Coffee, North Vancouver, BC", "$2.99")).toEqual({
      storeName: "Starbucks Coffee",
      storeKey: "starbucks coffee",
      amount: 2.99,
      foreignAmount: null,
    });
    expect(parsePurchase("!ndigo, Vancouver, BC", "$90.24")).toMatchObject({ storeName: "!ndigo", amount: 90.24 });
  });

  it("reads the store and the amount from a single field", () => {
    expect(parsePurchase("", "Brazil Gourmet, North Vancouver, BC\n$1,009.24")).toMatchObject({
      storeName: "Brazil Gourmet",
      amount: 1009.24,
    });
  });

  it("does not take a store that starts with a number for the amount", () => {
    expect(parsePurchase("7-Eleven", "$3.00")).toMatchObject({ storeName: "7-Eleven", amount: 3 });
    expect(parsePurchase("99 Nursery", 12.5)).toMatchObject({ error: "No amount found" });
    expect(parsePurchase("99 Nursery", "12.50")).toMatchObject({ storeName: "99 Nursery", amount: 12.5 });
  });

  it("keeps the original text of other currencies", () => {
    expect(parsePurchase("Steam", "US$10.00")).toMatchObject({ amount: 10, foreignAmount: "US$10.00" });
    expect(parsePurchase("Steam", "10.00 USD")).toMatchObject({ foreignAmount: "10.00 USD" });
    expect(parsePurchase("Steam", "CA$10.00")).toMatchObject({ foreignAmount: null });
  });

  it("refuses what is not a purchase", () => {
    for (const [store, amount] of [
      ["Starbucks", "Declined"],
      ["Refund from Starbucks", "$2.99"],
      ["Starbucks", "-$2.99"],
      ["Starbucks", "$0.00"],
      ["Starbucks", undefined],
      [undefined, "$2.99"],
    ]) {
      expect(parsePurchase(store, amount)).toHaveProperty("error");
    }
  });
});

describe("toStoreKey", () => {
  it("ignores case, accents, punctuation and branch numbers", () => {
    expect(toStoreKey("STARBUCKS COFFEE #1234")).toBe(toStoreKey("Starbucks Coffee"));
    expect(toStoreKey("Café Crème")).toBe("cafe creme");
    expect(toStoreKey("7-Eleven")).toBe("7 eleven");
  });
});

describe("todayIn", () => {
  it("uses the day of the user, not of the server", () => {
    const lateEvening = new Date("2027-01-01T05:30:00Z");
    expect(todayIn("America/Vancouver", lateEvening).toISOString()).toBe("2026-12-31T00:00:00.000Z");
    expect(todayIn(null, lateEvening).toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });
});

describe("guessCategory", () => {
  it("suggests a category for common stores", () => {
    expect(guessCategory("starbucks coffee")?.category).toBe("Coffee");
    expect(guessCategory(toStoreKey("!ndigo"))?.category).toBe("Shopping");
    expect(guessCategory(toStoreKey("Save-On-Foods #2210"))?.category).toBe("Groceries");
    expect(guessCategory("uber eats")?.category).toBe("Restaurants/Takeaway");
    expect(guessCategory("brazil gourmet")).toBeNull();
  });
});
