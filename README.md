# Trackfi

Trackfi puts subscription renewals, spending and expected income on one calendar.
Set a monthly budget, attach receipts and forecast the next 3, 6 or 12 months of revenue.
The app supports English and French.

## How the forecast works

With €1,000 every two weeks starting January 1, 2024, you get paid on
January 1, 15 and 29. That’s €3,000 in January and €2,000 each in February
and March. An API test verifies all [12 monthly totals](examples/biweekly-income.json)
shown on the landing page.

The [forecast](apps/api/src/revenue.ts) counts scheduled payments in each
calendar month, including the full current month. Each variable source adds
one monthly estimate. [Tests](apps/api/test/unit/revenue.test.ts) cover one-time
income, leap days and year boundaries.

[Budget reports](apps/api/src/expenses.ts) count spending through the selected
date. A budget that resets on February 28 resets again on March 28.
Changing currency relabels saved amounts without applying an exchange rate.
Trackfi rounds to the new currency’s precision, with a minimum of one minor unit.

## Run locally

Install [mise](https://mise.jdx.dev/). From the repository root, review
[the tool versions](mise.toml) and trust them if prompted.

```sh
mise install
mise exec -- pnpm install --frozen-lockfile
mise exec -- pnpm setup:local
mise exec -- pnpm dev
```

Open [English](http://localhost:5173/en) or [Français](http://localhost:5173/fr).
The [API health check](http://localhost:8787/health) should return
`{"status":"ok","service":"trackfi-api"}`.
Setup creates missing local config files, generates a development auth secret and
applies migrations to local D1. A new database starts in waitlist mode.

[Use the dashboard without sending mail](docs/local-development.md) or
[configure a Cloudflare deployment](docs/deployment.md).

## Change the code

The [React client](apps/web/src) calls a [Hono Worker](apps/api/src/index.ts).
D1 stores account data and R2 stores receipts. A queue delivers budget alerts.
The [UI package](packages/ui/src) owns shared components and
[localization](packages/localization) owns both message catalogs.

Run `mise exec -- pnpm check` for formatting, lint, types, tests and builds,
including the Worker dry run and Pages Functions. See [AGENTS.md](AGENTS.md)
for focused checks and generated files.
