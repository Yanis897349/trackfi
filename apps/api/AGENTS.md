# Worker changes

- Start at [the entry point](src/index.ts). HTTP, queue and scheduled handlers
  share [bindings](src/types.ts). Prefer Web APIs. Add compatibility flags only
  when a dependency requires one.
- Use `requireUser` for reads and `requireUserMutation` for writes. Bind the
  session user ID in every account query. Test a second user's access to
  identifiers and receipt downloads.
- Store money in integer minor units. Keep date-only calculations in
  [date.ts](src/date.ts) and step recurrences from the original anchor.
  Keep [budget periods and pace](src/expenses.ts) independent of D1. Test the
  [summary](src/expense-summary.ts) with transactions on both sides of the reset
  and after the report date.
- Add a new timestamped SQL file under [migrations](migrations). Integration
  tests import [setup](test/support/setup.ts) to apply the directory to D1.
  Use [request helpers](test/support/requests.ts) and stub external calls.
- After changing [Wrangler bindings](wrangler.jsonc), run
  `mise exec -- pnpm --filter @trackfi/api cf-typegen` from the repository root.
  Commit the regenerated `worker-configuration.d.ts` and update test bindings in
  [vitest.config.ts](vitest.config.ts).
- Test delivery failures and retries with a fake provider. Keep the notification
  ID stable across attempts and check the stored delivery state.
