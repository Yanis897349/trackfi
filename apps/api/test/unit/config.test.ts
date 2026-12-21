import { env } from "cloudflare:workers"
import { describe, expect, it } from "vitest"

import { getAuthSecret, getTurnstileSecret } from "../../src/config"
import { sendWaitlistConfirmation } from "../../src/email"
import type { Bindings } from "../../src/types"

function withoutSecrets(baseUrl: string) {
  return {
    ...(env as unknown as Bindings),
    AUTH_BASE_URL: baseUrl,
    BETTER_AUTH_SECRET: "",
    TURNSTILE_SECRET_KEY: "",
    RESEND_API_KEY: "",
  }
}

describe("local development defaults", () => {
  it.each([
    "http://localhost:8787",
    "http://127.0.0.1:8787",
    "http://[::1]:8787",
  ])("allows a loopback origin at %s", async (url) => {
    const local = withoutSecrets(url)
    expect(getAuthSecret(local)).toBeTruthy()
    expect(getTurnstileSecret(local)).toBeTruthy()
    await expect(
      sendWaitlistConfirmation(local, "user@example.com")
    ).resolves.toBeUndefined()
  })

  it.each([
    "https://localhost.example.com",
    "https://api.example.com/localhost",
    "invalid",
    "",
  ])("requires configured secrets at %s", async (url) => {
    const remote = withoutSecrets(url)
    expect(() => getAuthSecret(remote)).toThrow("BETTER_AUTH_SECRET")
    expect(() => getTurnstileSecret(remote)).toThrow("TURNSTILE_SECRET_KEY")
    await expect(
      sendWaitlistConfirmation(remote, "user@example.com")
    ).rejects.toThrow("RESEND_API_KEY")
  })
})
