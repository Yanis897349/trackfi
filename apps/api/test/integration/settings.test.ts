import { env } from "cloudflare:workers"
import { describe, expect, it } from "vitest"

import { createUserSession, userApi } from "../support/requests"

import "../support/setup"

describe("settings", () => {
  it("saves locale and currency together while preserving currency-only callers", async () => {
    const cookie = await createUserSession()

    const initial = await (
      await userApi("/api/settings", cookie)
    ).json<{
      settings: { currency: string | null; locale: string }
    }>()
    expect(initial.settings).toMatchObject({ currency: null, locale: "en" })

    const updated = await userApi("/api/settings", cookie, {
      method: "PATCH",
      body: { currency: "EUR", locale: "fr" },
    })
    expect(updated.status).toBe(200)
    expect(await updated.json()).toMatchObject({
      settings: { currency: "EUR", locale: "fr" },
    })

    const compatible = await userApi("/api/settings", cookie, {
      method: "PATCH",
      body: { currency: "USD" },
    })
    expect(compatible.status).toBe(200)
    expect(await compatible.json()).toMatchObject({
      settings: { currency: "USD", locale: "fr" },
    })
  })

  it("requires confirmation before relabeling a budget even without transactions", async () => {
    const cookie = await accountWithBudget("EUR", 12_550, 5)
    const relabel = (confirmRelabel = false) =>
      userApi("/api/settings", cookie, {
        method: "PATCH",
        body: { currency: "JPY", confirmRelabel },
      })
    const conflict = await relabel()
    expect(conflict.status).toBe(409)
    await expect(conflict.json()).resolves.toMatchObject({
      error: "currency_change_requires_confirmation",
      expenseCount: 0,
    })
    await expect(
      (await userApi("/api/expenses/settings", cookie)).json()
    ).resolves.toMatchObject({
      settings: { monthlyBudgetMinor: 12_550, dailyTargetMinor: 5 },
    })
    expect((await relabel(true)).status).toBe(200)
    await expect(
      (await userApi("/api/expenses/settings", cookie)).json()
    ).resolves.toMatchObject({
      settings: { monthlyBudgetMinor: 126, dailyTargetMinor: 1 },
    })
  })

  it("rounds either side of half a minor unit exactly when reducing precision", async () => {
    const cookie = await accountWithBudget(
      "KWD",
      9_007_199_254_640_500,
      9_007_199_254_640_499
    )
    const response = await userApi("/api/settings", cookie, {
      method: "PATCH",
      body: { currency: "JPY", confirmRelabel: true },
    })
    expect(response.status).toBe(200)
    await expect(
      (await userApi("/api/expenses/settings", cookie)).json()
    ).resolves.toMatchObject({
      settings: {
        monthlyBudgetMinor: 9_007_199_254_641,
        dailyTargetMinor: 9_007_199_254_640,
      },
    })
  })

  it("keeps an unset budget empty when reducing the scale of a daily target", async () => {
    const cookie = await accountWithBudget("EUR", null, 250)
    const result = await userApi("/api/settings", cookie, {
      method: "PATCH",
      body: { currency: "JPY", confirmRelabel: true },
    })
    expect(result.status).toBe(200)
    await expect(
      (await userApi("/api/expenses/settings", cookie)).json()
    ).resolves.toMatchObject({
      settings: { monthlyBudgetMinor: null, dailyTargetMinor: 3 },
    })
  })

  it("leaves settings and amounts untouched when the new scale exceeds safe integers", async () => {
    const cookie = await accountWithBudget("JPY", null, 100_000_000_000_000)
    const response = await userApi("/api/settings", cookie, {
      method: "PATCH",
      body: { currency: "EUR", locale: "fr", confirmRelabel: true },
    })
    expect(response.status).toBe(409)
    await expect(response.json()).resolves.toMatchObject({
      error: "currency_amount_out_of_range",
    })
    await expect(
      (await userApi("/api/settings", cookie)).json()
    ).resolves.toMatchObject({
      settings: { currency: "JPY", locale: "en" },
    })
    await expect(
      (await userApi("/api/expenses/settings", cookie)).json()
    ).resolves.toMatchObject({
      settings: {
        monthlyBudgetMinor: null,
        dailyTargetMinor: 100_000_000_000_000,
      },
    })
  })

  it("rescales a budget once across concurrent requests to switch to the same currency", async () => {
    const cookie = await accountWithBudget("EUR", 100_000, 1000)
    const relabel = () =>
      userApi("/api/settings", cookie, {
        method: "PATCH",
        body: { currency: "JPY", confirmRelabel: true },
      })
    const results = await Promise.all([relabel(), relabel()])
    expect(results.map((response) => response.status)).toEqual([200, 200])
    await expect(
      (await userApi("/api/expenses/settings", cookie)).json()
    ).resolves.toMatchObject({
      settings: { monthlyBudgetMinor: 1000, dailyTargetMinor: 10 },
    })
  })

  it("keeps the winning currency, locale and stored precision together on competing saves", async () => {
    const cookie = await accountWithBudget("EUR", 100_000, 1000)
    const requests = [
      { currency: "JPY", locale: "fr" },
      { currency: "KWD", locale: "en" },
    ]
    const results = await Promise.all(
      requests.map((settings) =>
        userApi("/api/settings", cookie, {
          method: "PATCH",
          body: { ...settings, confirmRelabel: true },
        })
      )
    )
    expect(results.some((response) => response.ok)).toBe(true)
    for (const response of results) {
      if (!response.ok) {
        expect(response.status).toBe(409)
        await expect(response.json()).resolves.toEqual({
          error: "settings_changed",
        })
      }
    }
    const { settings } = await (
      await userApi("/api/settings", cookie)
    ).json<{ settings: { currency: string; locale: string } }>()
    const winner = requests.findIndex(
      (request) => request.currency === settings.currency
    )
    expect(winner).toBeGreaterThanOrEqual(0)
    expect(results[winner]!.ok).toBe(true)
    expect(settings.locale).toBe(requests[winner]!.locale)
    await expect(
      (await userApi("/api/expenses/settings", cookie)).json()
    ).resolves.toMatchObject({
      settings: {
        monthlyBudgetMinor: settings.currency === "JPY" ? 1000 : 1_000_000,
      },
    })
  })

  it("defaults budget emails on and validates persisted preference updates", async () => {
    const cookie = await createUserSession()

    expect(
      await (await userApi("/api/settings/notifications", cookie)).json()
    ).toEqual({
      preferences: { budgetAlertsEnabled: true, updatedAt: null },
    })

    const invalid = await userApi("/api/settings/notifications", cookie, {
      method: "PATCH",
      body: { budgetAlertsEnabled: "no" },
    })
    expect(invalid.status).toBe(400)

    const updated = await userApi("/api/settings/notifications", cookie, {
      method: "PATCH",
      body: { budgetAlertsEnabled: false },
    })
    expect(updated.status).toBe(200)
    expect(await updated.json()).toMatchObject({
      preferences: { budgetAlertsEnabled: false },
    })
  })

  it("enforces the settings password policy and starts verified email changes", async () => {
    const cookie = await createUserSession()
    const session = await (
      await userApi("/api/auth/get-session", cookie)
    ).json<{ user: { email: string; id: string } }>()

    const weakPassword = await userApi("/api/auth/change-password", cookie, {
      method: "POST",
      body: {
        currentPassword: "correct-horse-battery-staple",
        newPassword: "too-short",
        revokeOtherSessions: false,
      },
    })
    expect(weakPassword.status).toBe(400)
    expect(await weakPassword.json()).toEqual({ code: "PASSWORD_POLICY" })

    const changedPassword = await userApi("/api/auth/change-password", cookie, {
      method: "POST",
      body: {
        currentPassword: "correct-horse-battery-staple",
        newPassword: "new-password-12!",
        revokeOtherSessions: false,
      },
    })
    expect(changedPassword.status).toBe(200)

    const newEmail = `changed-${crypto.randomUUID()}@example.com`
    const changeEmail = await userApi("/api/auth/change-email", cookie, {
      method: "POST",
      body: {
        newEmail,
        callbackURL: "/dashboard/settings?tab=security",
      },
    })
    expect(changeEmail.status).toBe(200)
    expect(
      await env.DB.prepare('SELECT email FROM "user" WHERE id = ?')
        .bind(session.user.id)
        .first<{ email: string }>()
    ).toEqual({ email: session.user.email })
  })
})

async function accountWithBudget(
  currency: string,
  monthlyBudgetMinor: number | null,
  dailyTargetMinor: number
) {
  const cookie = await createUserSession()
  const account = await userApi("/api/settings", cookie, {
    method: "PATCH",
    body: { currency },
  })
  expect(account.status).toBe(200)
  const budget = await userApi("/api/expenses/settings", cookie, {
    method: "PATCH",
    body: {
      monthlyBudgetMinor,
      dailyTargetMinor,
      resetDay: 1,
      rolloverEnabled: false,
      approachingThreshold: 80,
      limitThreshold: 100,
    },
  })
  expect(budget.status).toBe(200)
  return cookie
}
