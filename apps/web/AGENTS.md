# Web changes

- Add routes under [src/routes](src/routes). Run the web build to regenerate
  `src/routeTree.gen.ts` and include that diff with the route change.
- Pair [query options](src/lib) with the matching mutation invalidations in
  [hooks](src/hooks). Include date and filter inputs in both request and cache key.
- Keep amount inputs as strings. Use [`moneyInput`](src/lib/currency.ts) for
  the step, display and parse rules. Cover currencies with 0, 2 and 3 decimals.
- Update English and French [messages](../../packages/localization/messages)
  together. Package scripts compile Paraglide. Leave `src/paraglide` generated.
- Test user-visible behavior with [the web fixtures](src/test). Fix the query
  range in the test URL when asserting a particular month. Exercise keyboard
  access and reduced motion when changing an overlay or interaction.
- The landing page uses the [forecast example](../../examples/biweekly-income.json).
  For changes to its payments, run the API revenue test and `src/app.test.tsx`.
- [Pages Functions](functions) run separately from Vite. From the repository
  root, run `mise exec -- pnpm --filter @trackfi/web build:functions` after
  changing landing-page imports or server rendering.
