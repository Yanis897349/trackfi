import { currencyFractionDigits } from "@trackfi/localization"

import example from "../../../../examples/biweekly-income.json"
import { intlLocale } from "./i18n"

// The API test checks this series against the same recurrence used by the dashboard.
export function forecastExample() {
  const locale = intlLocale()
  const monthName = new Intl.DateTimeFormat(locale, {
    month: "long",
    timeZone: "UTC",
  })
  const money = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: example.currency,
    maximumFractionDigits: 0,
  })
  const scale = 10 ** currencyFractionDigits(example.currency)
  const format = (amountMinor: number) => money.format(amountMinor / scale)
  const peak = Math.max(...example.series.map(({ amountMinor }) => amountMinor))
  return {
    year: example.paymentAnchor.slice(0, 4),
    payment: format(example.paymentMinor),
    format,
    series: example.series.map(({ month, amountMinor }) => ({
      month: monthName.format(new Date(`${month}-01T00:00:00Z`)),
      amount: format(amountMinor),
      height: (amountMinor / peak) * 100,
    })),
  }
}

export type ForecastExample = ReturnType<typeof forecastExample>
