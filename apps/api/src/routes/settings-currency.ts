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
  const scale =
    currencyMinorUnitScale(nextCurrency) /
    currencyMinorUnitScale(previousCurrency)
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
  scale: number
) {
  if (scale === 1) return []
  // The confirmation check precedes the transaction. Recheck the source
  // currency in every write so concurrent requests cannot rescale twice.
  const owner =
    "user_id = (SELECT user_id FROM user_settings WHERE user_id = ?2 AND currency = ?3)"
  return [
    database
      .prepare(
        `UPDATE subscriptions
        SET amount_minor = MAX(1, CAST(ROUND(amount_minor * ?1) AS INTEGER))
        WHERE ${owner}`
      )
      .bind(scale, userId, previousCurrency),
    database
      .prepare(
        `UPDATE expense_transactions
        SET amount_minor = MAX(1, CAST(ROUND(amount_minor * ?1) AS INTEGER))
        WHERE ${owner}`
      )
      .bind(scale, userId, previousCurrency),
    database
      .prepare(
        `UPDATE expense_settings SET
          monthly_budget_minor = CASE
            WHEN monthly_budget_minor IS NULL THEN NULL
            ELSE MAX(1, CAST(ROUND(monthly_budget_minor * ?1) AS INTEGER))
          END,
          daily_target_minor = CASE
            WHEN daily_target_minor IS NULL THEN NULL
            ELSE MAX(1, CAST(ROUND(daily_target_minor * ?1) AS INTEGER))
          END
        WHERE ${owner}`
      )
      .bind(scale, userId, previousCurrency),
    database
      .prepare(
        `UPDATE revenue_sources
        SET amount_minor = MAX(1, CAST(ROUND(amount_minor * ?1) AS INTEGER))
        WHERE ${owner}`
      )
      .bind(scale, userId, previousCurrency),
  ]
}
