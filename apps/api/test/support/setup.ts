import { applyD1Migrations, type D1Migration } from "cloudflare:test"
import { env } from "cloudflare:workers"
import { afterEach, beforeAll, beforeEach, inject, vi } from "vitest"

declare module "vitest" {
  interface ProvidedContext {
    migrations: D1Migration[]
  }
}

beforeAll(() => applyD1Migrations(env.DB, inject("migrations")))

beforeEach(async () => {
  await env.DB.prepare(
    "UPDATE feature_flags SET enabled = 1 WHERE key = 'waitlist_mode'"
  ).run()
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString()
      if (url.includes("challenges.cloudflare.com/turnstile")) {
        return Response.json({ success: true })
      }
      throw new Error(`Unexpected outbound request: ${url}`)
    })
  )
})

afterEach(() => vi.unstubAllGlobals())
