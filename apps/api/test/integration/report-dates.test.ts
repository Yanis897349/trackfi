import { expect, it } from "vitest"

import { createUserSession, userApi } from "../support/requests"
import "../support/setup"

it("distinguishes an omitted date from an invalid report date", async () => {
  const cookie = await createUserSession()
  for (const path of [
    "/api/revenue-sources",
    "/api/subscriptions/summary",
    "/api/expenses",
  ]) {
    expect((await userApi(path, cookie)).status, path).toBe(200)
  }
  for (const path of [
    "/api/revenue-sources?asOf=",
    "/api/revenue-sources/summary?asOf=",
    "/api/subscriptions?asOf=",
    "/api/subscriptions/summary?asOf=",
    "/api/expenses/summary?asOf=",
    "/api/revenue-sources/summary?asOf=9999-12-01",
    "/api/subscriptions/calendar?month=9999-12",
    "/api/dashboard/overview?from=0100-01-01&to=0100-01-31",
    "/api/expenses?from=",
    "/api/expenses?to=",
    "/api/dashboard/calendar?month=0000-02",
    "/api/dashboard/calendar?month=9999-12",
  ]) {
    const response = await userApi(path, cookie)
    expect.soft(response.status, path).toBe(400)
  }
})
