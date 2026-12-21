# Deploy Trackfi on Cloudflare

[CI](../.github/workflows/ci.yml) checks pull requests and pushes to `main`.
Deployment requires a successful push build on `main` and the repository
variable `CLOUDFLARE_DEPLOY_ENABLED=true`. Leave it unset during setup.

## Configure the target account

1. Review [the Worker configuration](../apps/api/wrangler.jsonc). It contains
   the project's D1 ID and origins. For a separate instance, provision D1 and
   the private R2 receipt bucket, set your database ID, and check the queue
   names and rate limit namespace. Keep the binding names unchanged.
2. Create a Direct Upload Pages project with `main` as its production branch.
   Check its name in [the Pages configuration](../apps/web/wrangler.jsonc).
3. Set the Worker variables `APP_ORIGIN` to the web origin and `AUTH_BASE_URL`
   to the API origin. Use HTTPS with no trailing slash. Set Pages `API_URL` and
   the Actions variable `TRACKFI_API_URL` to that same API origin. The Pages
   Function reads the former and the browser build reads the latter.
4. Configure a Turnstile widget for the web hostname and a verified Resend
   sender. Set `EMAIL_FROM` and the comma-separated `ADMIN_EMAILS` on the Worker.
   A listed address can request the first invitation through the waitlist.

## Configure secrets and public build values

Store `BETTER_AUTH_SECRET`, `RESEND_API_KEY` and `TURNSTILE_SECRET_KEY` as Worker
secrets. Use a fresh random auth secret with at least 32 bytes of entropy.
For each secret, authenticate Wrangler to the target account and run, for example,
`mise exec -- pnpm --filter @trackfi/api exec wrangler secret put BETTER_AUTH_SECRET`.
Enter its value at the prompt.

In GitHub, protect the `production` environment and set `CLOUDFLARE_ACCOUNT_ID`
and `CLOUDFLARE_API_TOKEN` there. Scope the token to the target account and the
Worker, D1, Queues and Pages operations in CI. Set `TURNSTILE_SITE_KEY` and
`BRANDFETCH_CLIENT_ID` alongside `TRACKFI_API_URL` as repository variables.
All three are public browser configuration. Keep secrets out of `VITE_*`.

## Release and verify

- Run `mise exec -- pnpm check`. Review pending SQL against the running Worker.
  Migrations run first, so keep the previous version compatible and record a D1
  recovery point before destructive changes.
- When enabled, CI provisions the mail and dead-letter queues, applies D1
  migrations, deploys the Worker and then publishes Pages with its Functions.
- Check `/health` and `/api/config` on the Worker and `/en` and `/fr` on Pages.
  Verify sign-in, a receipt round trip and a budget alert with a test account.
  Inspect the one-minute reconciliation trigger, queue retries and dead letters.
- For a stalled alert, check `notification_deliveries` by notification ID.
  A worker can reclaim a `sending` attempt after two minutes. Retry with the
  same ID to preserve the provider’s idempotency key.
- If a release fails, disable further deployments and inspect the first failed
  step. Revert to a compatible application version or fix forward. A code
  rollback leaves applied D1 migrations in place.
