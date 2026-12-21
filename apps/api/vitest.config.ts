import { fileURLToPath } from "node:url"
import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin"
import { defineConfig } from "vitest/config"

const migrationsDir = fileURLToPath(new URL("./migrations/", import.meta.url))

export default defineConfig({
  test: {
    provide: { migrations: await readD1Migrations(migrationsDir) },
  },
  plugins: [
    cloudflareTest({
      wrangler: { configPath: "./wrangler.jsonc" },
      miniflare: {
        bindings: {
          APP_ORIGIN: "http://localhost:5173",
          AUTH_BASE_URL: "http://localhost:8787",
          EMAIL_FROM: "Trackfi <hello@example.com>",
          ADMIN_EMAILS: "",
          BETTER_AUTH_SECRET: "",
          RESEND_API_KEY: "",
          TURNSTILE_SECRET_KEY: "",
        },
      },
    }),
  ],
})
