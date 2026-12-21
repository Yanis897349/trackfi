import { calendarMonthRange } from "./calendar"
import { dashboardActivities } from "./dashboard-overview-activities"
import { addCalendarMonths, addDateOnlyDays, monthEndDateOnly } from "./date"
import type {
  DashboardActivity,
  DashboardRows,
} from "./dashboard-overview-types"
import { sumBy } from "./numbers"

export function dashboardCalendarRange(month: string) {
  const { monthStart, monthEnd, rangeStart } = calendarMonthRange(month)
  const nextMonth = addCalendarMonths(month, 1)
  return {
    month,
    monthStart,
    monthEnd,
    rangeStart,
    rangeEnd: addDateOnlyDays(rangeStart, 41),
    nextMonth,
    nextMonthEnd: monthEndDateOnly(`${nextMonth}-01`),
  }
}

export function dashboardCalendar({
  rows,
  currency,
  range,
}: {
  rows: DashboardRows
  currency: string | null
  range: ReturnType<typeof dashboardCalendarRange>
}) {
  const {
    month,
    monthStart,
    monthEnd,
    rangeStart,
    rangeEnd,
    nextMonth,
    nextMonthEnd,
  } = range
  const activities = dashboardActivities(rows, rangeStart, rangeEnd)
  const monthActivities = activities.filter(
    (activity) => activity.date >= monthStart && activity.date <= monthEnd
  )
  const nextMonthActivities = dashboardActivities(
    rows,
    `${nextMonth}-01`,
    nextMonthEnd
  )
  const inflowMinor = activityTotal(monthActivities, "in")
  const outflowMinor = activityTotal(monthActivities, "out")

  return {
    month,
    currency,
    range: { from: rangeStart, to: rangeEnd },
    activities,
    activityCount: monthActivities.length,
    inflowMinor,
    outflowMinor,
    netMinor: inflowMinor - outflowMinor,
    nextMonth: {
      month: nextMonth,
      firstActivity: nextMonthActivities[0] ?? null,
    },
  }
}

function activityTotal(
  activities: DashboardActivity[],
  direction: DashboardActivity["direction"]
) {
  return sumBy(
    activities.filter((activity) => activity.direction === direction),
    (activity) => activity.amountMinor
  )
}
