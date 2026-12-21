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
    const cookie = await createUserSession()
    const relabel = (currency: string, confirmRelabel = false) =>
      userApi("/api/settings", cookie, {
        method: "PATCH",
        body: { currency, confirmRelabel },
      })
    expect((await relabel("EUR")).status).toBe(200)
    const budget = await userApi("/api/expenses/settings", cookie, {
      method: "PATCH",
      body: {
        monthlyBudgetMinor: 12550,
        dailyTargetMinor: 5,
        resetDay: 1,
        rolloverEnabled: false,
        approachingThreshold: 80,
        limitThreshold: 100,
      },
    })
    expect(budget.status).toBe(200)
    const conflict = await relabel("JPY")
    expect(conflict.status).toBe(409)
    await expect(conflict.json()).resolves.toMatchObject({
      error: "currency_change_requires_confirmation",
      expenseCount: 0,
    })
    await expect(
      (await userApi("/api/expenses/settings", cookie)).json()
    ).resolves.toMatchObject({
      settings: { monthlyBudgetMinor: 12550, dailyTargetMinor: 5 },
    })
    expect((await relabel("JPY", true)).status).toBe(200)
    await expect(
      (await userApi("/api/expenses/settings", cookie)).json()
    ).resolves.toMatchObject({
      settings: { monthlyBudgetMinor: 126, dailyTargetMinor: 1 },
    })
  })

  it("leaves settings and amounts untouched when the new scale exceeds safe integers", async () => {
    const cookie = await createUserSession()
    expect(
      (
        await userApi("/api/settings", cookie, {
          method: "PATCH",
          body: { currency: "JPY" },
        })
      ).status
    ).toBe(200)
    const budget = await userApi("/api/expenses/settings", cookie, {
      method: "PATCH",
      body: {
        monthlyBudgetMinor: null,
        dailyTargetMinor: 100_000_000_000_000,
        resetDay: 1,
        rolloverEnabled: false,
        approachingThreshold: 80,
        limitThreshold: 100,
      },
    })
    expect(budget.status).toBe(200)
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
