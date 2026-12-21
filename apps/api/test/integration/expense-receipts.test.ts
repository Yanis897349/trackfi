import { env } from "cloudflare:workers"
import { expect, it, vi } from "vitest"

import { todayDateOnly } from "../../src/date"
import { findExpenseRow, updateExpenseRow } from "../../src/expense-database"
import { reconcileExpenseNotifications } from "../../src/notification-delivery"
import type { Bindings } from "../../src/types"
import { expenseBody } from "../support/fixtures"
import {
  createUserSession,
  userApi,
  userMultipartApi,
} from "../support/requests"
import "../support/setup"

const pdf = "%PDF-1.7\nreceipt"

async function account() {
  const cookie = await createUserSession()
  await userApi("/api/settings", cookie, {
    method: "PATCH",
    body: { currency: "EUR" },
  })
  const { user } = await (
    await userApi("/api/auth/get-session", cookie)
  ).json<{ user: { id: string } }>()
  return { cookie, userId: user.id }
}

function submitReceipt(cookie: string) {
  return userMultipartApi("/api/expenses", cookie, {
    payload: expenseBody({ transactionDate: todayDateOnly() }),
    receipt: new File([pdf], "expense.pdf", { type: "application/pdf" }),
  })
}

it("retains a committed receipt when alerts fail and reconciles the alert later", async () => {
  const { cookie, userId } = await account()
  await userApi("/api/expenses/settings", cookie, {
    method: "PATCH",
    body: {
      monthlyBudgetMinor: 120_000,
      dailyTargetMinor: null,
      resetDay: 1,
      rolloverEnabled: false,
      approachingThreshold: 80,
      limitThreshold: 100,
    },
  })
  await env.DB.prepare(
    `CREATE TRIGGER simulate_alert_failure BEFORE INSERT ON notifications
    BEGIN SELECT RAISE(ABORT,'alert unavailable'); END`
  ).run()
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  try {
    const response = await submitReceipt(cookie)
    expect.soft(response.status).toBe(201)
    const { expenses } = await (
      await userApi("/api/expenses", cookie)
    ).json<{ expenses: { id: string }[] }>()
    expect(expenses).toHaveLength(1)
    const file = await userApi(
      `/api/expenses/${expenses[0]!.id}/receipt`,
      cookie
    )
    expect.soft(file.status).toBe(200)
    expect
      .soft(new Uint8Array(await file.arrayBuffer()))
      .toEqual(new TextEncoder().encode(pdf))
    expect(log).toHaveBeenCalledWith(
      "Budget alert evaluation failed after an expense update"
    )
  } finally {
    log.mockRestore()
    await env.DB.prepare("DROP TRIGGER simulate_alert_failure").run()
  }
  await reconcileExpenseNotifications(env as unknown as Bindings)
  expect(
    await env.DB.prepare(
      "SELECT COUNT(*) AS count FROM notifications WHERE user_id = ?"
    )
      .bind(userId)
      .first("count")
  ).toBe(1)
})

it("removes the staged object if D1 rejects the expense", async () => {
  const { cookie, userId } = await account()
  await env.DB.prepare(
    `CREATE TRIGGER simulate_expense_failure BEFORE INSERT ON expense_transactions
    BEGIN SELECT RAISE(ABORT,'storage unavailable'); END`
  ).run()
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  try {
    const response = await submitReceipt(cookie)
    expect(response.status).toBe(500)
    expect(
      (await env.EXPENSE_RECEIPTS.list({ prefix: `${userId}/` })).objects
    ).toHaveLength(0)
  } finally {
    log.mockRestore()
    await env.DB.prepare("DROP TRIGGER simulate_expense_failure").run()
  }
})

it("prevents a stale edit from restoring a removed receipt", async () => {
  const { cookie, userId } = await account()
  const { expense } = await (
    await submitReceipt(cookie)
  ).json<{ expense: { id: string } }>()
  const old = await findExpenseRow(env.DB, userId, expense.id)
  const result = await userApi(`/api/expenses/${expense.id}`, cookie, {
    method: "PATCH",
    body: { removeReceipt: true },
  })
  expect(result.status).toBe(200)
  const stale = await updateExpenseRow(
    env.DB,
    old!,
    { notes: "stale" },
    undefined
  )
  expect(stale).toBeNull()
  const saved = await findExpenseRow(env.DB, userId, expense.id)
  expect(saved?.receipt_key).toBeNull()
})

it("discards a staged replacement when the update loses a race", async () => {
  const { cookie, userId } = await account()
  const { expense } = await (
    await submitReceipt(cookie)
  ).json<{ expense: { id: string } }>()
  const existing = await findExpenseRow(env.DB, userId, expense.id)
  await env.DB.prepare(
    `CREATE TRIGGER simulate_stale_edit BEFORE UPDATE ON expense_transactions
    BEGIN SELECT RAISE(IGNORE); END`
  ).run()
  try {
    const response = await userMultipartApi(
      `/api/expenses/${expense.id}`,
      cookie,
      {
        method: "PATCH",
        payload: { notes: "other edit" },
        receipt: new File([pdf], "other.pdf", { type: "application/pdf" }),
      }
    )
    expect(response.status).toBe(409)
    await expect(response.json()).resolves.toEqual({ error: "expense_changed" })
    const { objects } = await env.EXPENSE_RECEIPTS.list({
      prefix: `${userId}/`,
    })
    expect(objects.map(({ key }) => key)).toEqual([existing?.receipt_key])
  } finally {
    await env.DB.prepare("DROP TRIGGER simulate_stale_edit").run()
  }
})
