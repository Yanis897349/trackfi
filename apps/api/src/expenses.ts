import {
  addDateOnlyDays,
  addCalendarMonths,
  dateOnlyDayDifference,
  dateOnlyParts,
} from "./date"

export function expensePeriod(asOf: string, resetDay: number) {
  // Budget resets stay on days 1–28, even when the 28th ends February.
  const month = asOf.slice(0, 7)
  const day = String(resetDay).padStart(2, "0")
  const offset = dateOnlyParts(asOf).day < resetDay ? -1 : 0
  const start = `${addCalendarMonths(month, offset)}-${day}`
  const nextStart = `${addCalendarMonths(month, offset + 1)}-${day}`
  return {
    start,
    end: addDateOnlyDays(nextStart, -1),
    nextStart,
  }
}

export function expenseBudgetPace({
  period,
  asOf,
  spentMinor,
  effectiveBudgetMinor,
}: {
  period: ReturnType<typeof expensePeriod>
  asOf: string
  spentMinor: number
  effectiveBudgetMinor: number | null
}) {
  const totalDays = dateOnlyDayDifference(period.start, period.nextStart)
  const elapsedDays = dateOnlyDayDifference(period.start, asOf) + 1
  const remainingDays = totalDays - elapsedDays
  const remainingMinor =
    effectiveBudgetMinor === null ? null : effectiveBudgetMinor - spentMinor
  const targetToDateMinor =
    effectiveBudgetMinor === null
      ? null
      : prorate(effectiveBudgetMinor, elapsedDays, totalDays)

  return {
    period: {
      start: period.start,
      end: period.end,
      elapsedDays,
      totalDays,
      remainingDays,
    },
    dailyPaceMinor: prorate(spentMinor, 1, elapsedDays),
    forecastMinor: prorate(spentMinor, totalDays, elapsedDays),
    remainingMinor,
    targetToDateMinor,
    recommendedDailyMinor:
      remainingMinor === null
        ? null
        : prorate(Math.max(0, remainingMinor), 1, Math.max(1, remainingDays)),
    pace:
      targetToDateMinor === null
        ? null
        : spentMinor > targetToDateMinor
          ? "above"
          : spentMinor < targetToDateMinor
            ? "below"
            : "on",
  }
}

// Multiply before dividing and round half up once. Even when both amounts
// fit in safe integers, the intermediate product may exceed that range.
function prorate(amountMinor: number, numerator: number, denominator: number) {
  const product = BigInt(amountMinor) * BigInt(numerator)
  const divisor = BigInt(denominator)
  return Number((product + divisor / 2n) / divisor)
}
