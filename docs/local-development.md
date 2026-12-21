# Sign in locally

Run [setup and development](../README.md#run-locally) first. Use a fresh checkout
and synthetic data. The example configuration uses Turnstile test keys and leaves
`RESEND_API_KEY` empty, so local email is skipped. Turnstile still needs network
access. The test suite stubs it.

1. In a second terminal at the repository root, open registration in **local D1**.

   ```sh
   mise exec -- pnpm --filter @trackfi/api exec wrangler d1 execute DB --local \
     --command "UPDATE feature_flags SET enabled = 0, updated_at = CURRENT_TIMESTAMP WHERE key = 'waitlist_mode'"
   ```

2. Open [Register](http://localhost:5173/en/register). Use `admin@example.test`
   from the [local example](../apps/api/.dev.vars.example) and a disposable password.
   The Worker assigns the role when the account is created.

3. Mark just that local address as verified, then [sign in](http://localhost:5173/en/login).

   ```sh
   mise exec -- pnpm --filter @trackfi/api exec wrangler d1 execute DB --local \
     --command "UPDATE user SET emailVerified = 1 WHERE email = 'admin@example.test'"
   ```

4. Choose a currency in Settings. Add a source in Revenue to see its payment dates.
   To restore the waitlist, run step 1 with `enabled = 1`.

## Local state

- Keep `apps/api/.dev.vars` and `apps/web/.env.local` private. The setup command
  leaves existing files intact. Set `VITE_BRANDFETCH_CLIENT_ID` to load logos.
  With a blank ID, the app displays initials.
- D1 and R2 use `apps/api/.wrangler/state`. Run `mise exec -- pnpm db:migrate:local`
  after pulling new migrations.
- Set both ports together for another checkout, for example
  `WEB_PORT=15173 API_PORT=18787 mise exec -- pnpm dev`. Use `localhost` for both
  origins. [Conductor](../.conductor/settings.toml) assigns these ports for you.
