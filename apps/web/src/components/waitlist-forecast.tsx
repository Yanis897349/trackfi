import type { ForecastExample } from "../lib/forecast-example"
import { m } from "../lib/i18n"

export function WaitlistForecast({ forecast }: { forecast: ForecastExample }) {
  return (
    <section className="flex min-h-[322px] flex-col justify-center gap-10 bg-white px-6 py-12 sm:px-12 lg:flex-row lg:items-center lg:justify-between">
      <div className="max-w-[650px] space-y-3">
        <p className="font-mono text-[10px] font-semibold tracking-[0.11em] text-[#2563eb] uppercase">
          + {m.waitlist_example_label({ year: forecast.year })}
        </p>
        <h2 className="text-[26px] leading-[1.08] font-semibold tracking-[-0.03em] text-balance sm:text-[36px] xl:text-[40px]">
          <span className="block">
            {m.waitlist_example_payment({ amount: forecast.payment })}
          </span>
          <span className="block">{m.waitlist_example_start()}</span>
        </h2>
      </div>
      <dl className="grid shrink-0 grid-cols-3 gap-2 sm:gap-8 xl:gap-12">
        {forecast.series.slice(0, 3).map(({ month, amount }) => (
          <div key={month} className="flex min-w-0 flex-col">
            <dt className="order-2 text-xs leading-4 text-[#606069]">
              {month}
            </dt>
            <dd className="order-1 mb-1.5 text-lg font-semibold tracking-[-0.02em] tabular-nums sm:text-[26px] xl:text-[28px]">
              {amount}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
