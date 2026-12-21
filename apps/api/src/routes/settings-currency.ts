import { currencyMinorUnitScale } from "../intl"

const supportedCurrencies = new Set(Intl.supportedValuesOf("currency"))

export function isSupportedCurrency(currency: string) {
  return supportedCurrencies.has(currency)
}

export async function getCurrencyRelabelImpact(
  database: D1Database,
  userId: string,
  previousCurrency: string,
  nextCurrency: string
) {
  const from = currencyMinorUnitScale(previousCurrency)
  const to = currencyMinorUnitScale(nextCurrency)
  const scale = {
    multiplier: Math.max(1, to / from),
    divisor: Math.max(1, from / to),
  }
  const impact = await database
    .prepare(
      `SELECT s.count AS subscriptions, e.count AS expenses, r.count AS revenueSources,
        MAX(s.largest, e.largest, r.largest, COALESCE(b.monthly_budget_minor, 0),
          COALESCE(b.daily_target_minor, 0)) AS largest
      FROM (SELECT COUNT(*) AS count, COALESCE(MAX(amount_minor), 0) AS largest
        FROM subscriptions WHERE user_id = ?1) s
      CROSS JOIN (SELECT COUNT(*) AS count, COALESCE(MAX(amount_minor), 0) AS largest
        FROM expense_transactions WHERE user_id = ?1) e
      CROSS JOIN (SELECT COUNT(*) AS count, COALESCE(MAX(amount_minor), 0) AS largest
        FROM revenue_sources WHERE user_id = ?1) r
      LEFT JOIN expense_settings b ON b.user_id = ?1`
    )
    .bind(userId)
    .first<{
      subscriptions: number
      expenses: number
      revenueSources: number
      largest: number
    }>()
  if (!impact) throw new Error("Missing currency relabel totals")
  return { ...impact, scale }
}

export function currencyRelabelStatements(
  database: D1Database,
  userId: string,
  previousCurrency: string,
  { multiplier, divisor }: { multiplier: number; divisor: number }
) {
  if (multiplier === divisor) return []
  // Force integer division even when the bound factor is a double.
  // A floating-point product can round 0.499 to 0.5 at large magnitudes.
  const factor = "CAST(?1 AS INTEGER)"
  function rescale(
    column: "amount_minor" | "monthly_budget_minor" | "daily_target_minor"
  ) {
    return multiplier > 1
      ? `${column} * ${factor}`
      : `MAX(1, (${column} + ${factor} / 2) / ${factor})`
  }
  // The confirmation check precedes the transaction. Recheck the source
  // currency in every write so concurrent requests cannot rescale twice.
  function update(statement: string) {
    return database
      .prepare(
        `${statement} WHERE user_id = (
          SELECT user_id FROM user_settings WHERE user_id = ?2 AND currency = ?3
        )`
      )
      .bind(Math.max(multiplier, divisor), userId, previousCurrency)
  }
  const amount = rescale("amount_minor")
  return [
    update(`UPDATE subscriptions SET amount_minor = ${amount}`),
    update(`UPDATE expense_transactions SET amount_minor = ${amount}`),
    update(`UPDATE expense_settings SET
      monthly_budget_minor = ${rescale("monthly_budget_minor")},
      daily_target_minor = ${rescale("daily_target_minor")}`),
    update(`UPDATE revenue_sources SET amount_minor = ${amount}`),
  ]
}
