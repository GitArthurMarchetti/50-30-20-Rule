import { describe, expect, it } from "vitest";
import { findNewMovements, parseMovements } from "@/app/lib/utils/bank-statement";

const email = (movements: string, balance: number | null = null) => ({ movements: parseMovements(movements), balance });
const show = (movements: ReturnType<typeof findNewMovements>) =>
  movements.map(({ code, amount, isIncoming }) => `${isIncoming ? "+" : "-"}${amount} ${code}`);

describe("parseMovements", () => {
  it("reads the list of the email", () => {
    expect(parseMovements("DEPOSIT $120.00 POS PURCHASE $18.40\nCUST TRF DR $1,170.00")).toEqual([
      { code: "DEPOSIT", amount: 120 },
      { code: "POS PURCHASE", amount: 18.4 },
      { code: "CUST TRF DR", amount: 1170 },
    ]);
    expect(parseMovements("nothing here")).toEqual([]);
  });
});

describe("findNewMovements", () => {
  const monday = email("POS PURCHASE $30.00 POS PURCHASE $9.00 WITHDRAWAL $50.00", 500);

  it("takes everything from the first email", () => {
    expect(findNewMovements(null, monday)).toHaveLength(3);
  });

  it("does not repeat a movement that was already there", () => {
    expect(findNewMovements(monday, monday)).toEqual([]);
    const tuesday = email("PAYROLL $400.00 POS PURCHASE $30.00 POS PURCHASE $9.00", 900);
    expect(show(findNewMovements(monday, tuesday))).toEqual(["+400 PAYROLL"]);
  });

  it("uses the balance to tell a new equal purchase from an old one", () => {
    const before = email("POS PURCHASE $30.00 POS PURCHASE $30.00 POS PURCHASE $30.00", 500);
    const same = "POS PURCHASE $30.00 POS PURCHASE $30.00 POS PURCHASE $30.00";
    expect(findNewMovements(before, email(same, 500))).toEqual([]);
    expect(show(findNewMovements(before, email(same, 470)))).toEqual(["-30 POS PURCHASE"]);
    expect(findNewMovements(before, email(same, 440))).toHaveLength(2);
  });

  it("does not repeat movements when the bank changes their order", () => {
    const reordered = "POS PURCHASE $9.00 POS PURCHASE $4.00 POS PURCHASE $30.00";
    expect(show(findNewMovements(monday, email(reordered, 496)))).toEqual(["-4 POS PURCHASE"]);
    const withoutOverlap = "POS PURCHASE $9.00 POS PURCHASE $30.00 POS PURCHASE $4.00";
    expect(show(findNewMovements(monday, email(withoutOverlap)))).toEqual(["-4 POS PURCHASE"]);
  });

  it("reports the money that the email did not list", () => {
    const busy = email("POS PURCHASE $1.00 POS PURCHASE $2.00 POS PURCHASE $3.00", 394);
    expect(show(findNewMovements(monday, busy))[0]).toBe("-100 UNLISTED");
  });

  it("finds the direction of an unknown movement", () => {
    const list = "MYSTERY $20.00 POS PURCHASE $30.00 POS PURCHASE $9.00";
    expect(show(findNewMovements(monday, email(list, 520)))).toEqual(["+20 MYSTERY"]);
    expect(show(findNewMovements(monday, email(list, 480)))).toEqual(["-20 MYSTERY"]);
  });
});
