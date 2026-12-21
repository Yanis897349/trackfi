import { addDateOnlyDays } from "./date"
import {
  listExpenseRows,
  readExpenseSettings,
  serializeExpenseSettings,
} from "./expense-database"
import { expenseBudgetPace, expensePeriod } from "./expenses"

export async function readExpenseSummary(
  database: D1Database,
  userId: string,
  asOf: string
) {
  const [settingsRow, currency] = await Promise.all([
    readExpenseSettings(database, userId),
    database
      .prepare("SELECT currency FROM user_settings WHERE user_id = ?")
      .bind(userId)
      .first<{ currency: string }>(),
  ])
  const settings = serializeExpenseSettings(settingsRow)
  const period = expensePeriod(asOf, settings.resetDay)
  const { monthlyBudgetMinor } = settings
  const includePrevious =
    settings.rolloverEnabled && monthlyBudgetMinor !== null
  const from = includePrevious
    ? expensePeriod(addDateOnlyDays(period.start, -1), settings.resetDay).start
    : period.start
  const { results } = await listExpenseRows(database, userId, {
    from,
    to: asOf,
  })
  const included = results.filter((expense) => expense.status !== "declined")
  const current = included.filter(
    (expense) => expense.transaction_date >= period.start
  )
  const previousSpentMinor = sumAmount(
    included.filter((expense) => expense.transaction_date < period.start)
  )
  const spentMinor = sumAmount(current)
  const rolloverMinor = includePrevious
    ? Math.max(0, monthlyBudgetMinor - previousSpentMinor)
    : 0
  const effectiveBudgetMinor = monthlyBudgetMinor
    ? monthlyBudgetMinor + rolloverMinor
    : null
  const categoryTotals = new Map<string, number>()
  for (const expense of current) {
    categoryTotals.set(
      expense.category,
      (categoryTotals.get(expense.category) ?? 0) + expense.amount_minor
    )
  }
  const categoryBreakdown = [...categoryTotals]
    .map(([category, totalMinor]) => ({ category, totalMinor }))
    .sort((left, right) => right.totalMinor - left.totalMinor)

  return {
    currency: currency?.currency ?? null,
    settings,
    spentMinor,
    rolloverMinor,
    effectiveBudgetMinor,
    ...expenseBudgetPace({ period, asOf, spentMinor, effectiveBudgetMinor }),
    pendingCount: current.filter((expense) => expense.status === "pending")
      .length,
    missingReceiptCount: current.filter((expense) => !expense.receipt_key)
      .length,
    categoryBreakdown,
  }
}

function sumAmount(expenses: Array<{ amount_minor: number }>) {
  return expenses.reduce((total, expense) => total + expense.amount_minor, 0)
}
