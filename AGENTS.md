# Working on Trackfi

Use the pinned Node and pnpm versions through [mise](mise.toml). From the root,
run `mise exec -- pnpm install --frozen-lockfile`. Keep `pnpm-lock.yaml` as the
only lockfile. [Local setup](README.md#run-locally) is needed to start the app.
Tests run with disposable data and test bindings.

## Pick the shortest check that exercises the change

| Change                         | Start here                                                                      | Command from the root                                                                                    |
| ------------------------------ | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Forecast math                  | [Revenue](apps/api/src/revenue.ts), [recurrence](apps/api/src/subscriptions.ts) | `mise exec -- pnpm --filter @trackfi/api test test/unit/revenue.test.ts test/unit/subscriptions.test.ts` |
| Expense routes, D1 or receipts | [API guide](apps/api/AGENTS.md)                                                 | `mise exec -- pnpm --filter @trackfi/api test test/integration/expenses.test.ts`                         |
| Dashboard or navigation        | [Routes](apps/web/src/routes), [web guide](apps/web/AGENTS.md)                  | `mise exec -- pnpm --filter @trackfi/web test src/app-dashboard.test.tsx`                                |
| Shared components              | [UI](packages/ui/src)                                                           | `mise exec -- pnpm --filter @trackfi/ui test`                                                            |
| Messages                       | [English and French catalogs](packages/localization/messages)                   | `mise exec -- pnpm --filter @trackfi/localization test`                                                  |

Substitute the matching test file for other features. For a bug fix, reproduce
the failing case first. Keep dates explicit in time-dependent fixtures.

## Ownership and handoff

- Search the workspace before adding a helper. Share code only where behavior
  and runtime match. Split modules that mix responsibilities.
- Check current shadcn/ui components and blocks before creating a primitive.
  Adapt an existing pattern in `@trackfi/ui`. Keep product compositions in the app.
- Use `motion/react` and the shared `spring.fast`, `spring.moderate` or `spring.slow`
  from `@trackfi/ui/lib/springs`. Honor reduced motion. Prefer CSS for color changes.
- Run `mise exec -- pnpm check` and `git diff --check`. Review generated diffs,
  name any checks skipped and flag schema or binding changes.
- Use local D1 for development. Remote migrations, mail and deployments belong
  to the [release procedure](docs/deployment.md).
