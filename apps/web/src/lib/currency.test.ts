import { describe, expect, it } from "vitest"

import { formatMoney, moneyInput } from "./currency"

describe("money inputs", () => {
  it.each([
    ["JPY", 1, "20", 20],
    ["EUR", 0.01, "0.01", 1],
    ["EUR", 0.01, "90071992547409.90", 9_007_199_254_740_990],
    ["KWD", 0.001, "3.005", 3005],
  ] as const)(
    "round-trips %s amounts in minor units",
    (currency, step, decimal, minor) => {
      const input = moneyInput(currency)
      expect(input.step).toBe(step)
      expect(input.format(minor)).toBe(decimal)
      expect(input.parse(decimal)).toBe(minor)
    }
  )

  it("allows extra zeroes and rejects imprecise, unsafe or non-positive amounts", () => {
    const eur = moneyInput("EUR")
    expect(eur.format(null)).toBe("")
    expect(eur.parse(".50")).toBe(50)
    expect(eur.parse("12.3400")).toBe(1234)
    expect(moneyInput("JPY").parse("1.0")).toBe(1)
    expect(moneyInput("JPY").parse("1.01")).toBeNull()
    for (const invalid of [
      "",
      " ",
      "0",
      "-1",
      "1.005",
      "0.004",
      "12,99",
      "1e2",
      "Infinity",
      "90071992547409.92",
    ]) {
      expect(eur.parse(invalid), invalid).toBeNull()
    }
  })

  it("displays the exact amount shown in the editor", () => {
    expect(formatMoney(-9_007_199_254_740_990, "EUR")).toBe(
      "-€90,071,992,547,409.90"
    )
  })
})
