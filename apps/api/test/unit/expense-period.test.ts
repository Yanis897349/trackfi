import { describe, expect, it } from "vitest"

import { expensePeriod } from "../../src/expense-summary"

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
