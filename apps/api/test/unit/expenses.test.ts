import { describe, expect, it } from "vitest"

import { expenseBudgetPace, expensePeriod } from "../../src/expenses"

describe("budget periods", () => {
  it.each([
    ["2025-02-27", "2025-01-28", "2025-02-27", "2025-02-28"],
    ["2025-02-28", "2025-02-28", "2025-03-27", "2025-03-28"],
    ["2025-03-27", "2025-02-28", "2025-03-27", "2025-03-28"],
    ["2024-02-29", "2024-02-28", "2024-03-27", "2024-03-28"],
    ["2025-12-31", "2025-12-28", "2026-01-27", "2026-01-28"],
  ])("keeps day 28 fixed across %s", (asOf, start, end, nextStart) => {
    expect(expensePeriod(asOf, 28)).toEqual({ start, end, nextStart })
    expect(expensePeriod(nextStart, 28).start).toBe(nextStart)
  })
})

describe("budget pace", () => {
  it.each([
    ["2025-01-03", 100, 33, 1033],
    ["2025-01-31", 150, 5, 150],
    [
      "2025-01-02",
      581_109_629_338_079,
      290_554_814_669_040,
      9_007_199_254_740_225,
    ],
  ] as const)(
    "rounds the projected amount only once on %s",
    (asOf, spentMinor, dailyPaceMinor, forecastMinor) => {
      expect(
        expenseBudgetPace({
          period: expensePeriod(asOf, 1),
          asOf,
          spentMinor,
          effectiveBudgetMinor: null,
        })
      ).toMatchObject({
        dailyPaceMinor,
        forecastMinor,
        pace: null,
        remainingMinor: null,
        recommendedDailyMinor: null,
      })
    }
  )

  it("does not recommend negative spending when the budget is exceeded", () => {
    const asOf = "2024-02-29"
    expect(
      expenseBudgetPace({
        period: expensePeriod(asOf, 1),
        asOf,
        spentMinor: 150,
        effectiveBudgetMinor: 100,
      })
    ).toMatchObject({
      period: { elapsedDays: 29, remainingDays: 0 },
      targetToDateMinor: 100,
      pace: "above",
      remainingMinor: -50,
      recommendedDailyMinor: 0,
    })
  })
})
