import type { Hono } from "hono"

import { requireUser } from "../authorization"
import {
  dashboardCalendar,
  dashboardCalendarRange,
} from "../dashboard-calendar"
import { readDashboardData } from "../dashboard-data"
import { isReportDate } from "../date"
import type { AppEnv } from "../types"

export function registerDashboardCalendarRoute(app: Hono<AppEnv>) {
  app.get("/api/dashboard/calendar", async (context) => {
    const user = await requireUser(context)
    if (user instanceof Response) return user

    const month = context.req.query("month")
    if (!month || !isReportDate(`${month}-01`)) {
      return context.json({ error: "invalid_request" }, 400)
    }

    const range = dashboardCalendarRange(month)
    const data = await readDashboardData(context.env.DB, user.id, {
      from: range.rangeStart,
      to: range.nextMonthEnd,
    })
    return context.json({
      calendar: dashboardCalendar({
        rows: data.rows,
        currency: data.currency,
        range,
      }),
    })
  })
}
