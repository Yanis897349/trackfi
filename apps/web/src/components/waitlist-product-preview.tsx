import type { ForecastExample } from "../lib/forecast-example"
import { m } from "../lib/i18n"
import { TrackfiBrand } from "./trackfi-brand"

function PreviewMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-[#f0f0f0] p-2.5 xl:p-3">
      <p className="font-mono text-[8px] font-semibold tracking-[0.06em] text-[#606069] uppercase">
        {label}
      </p>
      <p className="mt-1.5 text-[17px] font-semibold text-[#111318]">{value}</p>
    </div>
  )
}

function UpcomingPayment({ name, price }: { name: string; price: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-white/10 py-3 first:border-t-0">
      <div>
        <p className="text-[11px] font-medium text-[#e4e4e7]">{name}</p>
        <p className="mt-0.5 font-mono text-[8px] tracking-[0.05em] text-[#a1a1aa] uppercase">
          {m.waitlist_preview_this_week()}
        </p>
      </div>
      <p className="text-[11px] font-semibold text-white">{price}</p>
    </div>
  )
}

export function WaitlistProductPreview({
  forecast,
}: {
  forecast: ForecastExample
}) {
  const renewals = [
    { name: m.waitlist_preview_workspace(), amountMinor: 2400 },
    { name: m.waitlist_preview_cloud(), amountMinor: 1800 },
    { name: m.waitlist_preview_music(), amountMinor: 1100 },
  ]
  const subscriptionTotal = renewals.reduce(
    (sum, item) => sum + item.amountMinor,
    0
  )
  return (
    <div
      role="img"
      aria-label={m.waitlist_preview_label()}
      className="relative mx-auto w-full max-w-[646px] pr-7 pb-8 pl-3 xl:pr-12"
    >
      <div
        aria-hidden="true"
        className="absolute top-10 right-0 bottom-0 left-[8%] rounded-[14px] bg-[#2563eb]"
      />
      <div
        aria-hidden="true"
        className="relative z-10 w-full max-w-[558px] rounded-xl bg-[#fafafa] p-4 text-[#111318] shadow-2xl shadow-black/20 sm:p-[22px]"
      >
        <div className="flex items-center justify-between gap-4">
          <TrackfiBrand compact />
          <p className="font-mono text-[9px] font-semibold tracking-[0.08em] text-[#606069] uppercase">
            {m.waitlist_preview_period({ year: forecast.year })}
          </p>
        </div>

        <div className="mt-4">
          <p className="text-lg font-semibold tracking-[-0.02em] sm:text-[21px]">
            {m.waitlist_preview_greeting()}
          </p>
          <p className="mt-1 text-[11px] text-[#71717a]">
            {m.waitlist_preview_summary()}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          <PreviewMetric
            label={m.nav_revenue()}
            value={forecast.series[0]!.amount}
          />
          <PreviewMetric
            label={m.nav_expenses()}
            value={forecast.format(124_000)}
          />
          <PreviewMetric
            label={m.nav_subscriptions()}
            value={forecast.format(subscriptionTotal)}
          />
        </div>

        <div className="mt-4 grid grid-cols-[minmax(0,2fr)_minmax(126px,1fr)] gap-3 sm:gap-4">
          <div className="rounded-lg border border-[#e4e4e7] bg-white p-3.5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[11px] font-semibold">
                {m.waitlist_preview_forecast()}
              </p>
              <p className="font-mono text-[8px] font-semibold tracking-[0.08em] text-[#71717a] uppercase">
                {m.waitlist_preview_range()}
              </p>
            </div>
            <div className="mt-5 grid h-44 grid-cols-12 gap-1 xl:gap-1.5">
              {forecast.series.map(({ month, height }) => (
                <div
                  key={month}
                  className="flex flex-col items-center justify-end gap-2"
                >
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className={
                        height === 100
                          ? "w-full rounded-t-sm bg-[#2563eb]"
                          : "w-full rounded-t-sm bg-[#d4d4d8]"
                      }
                      style={{ height: `${height}%` }}
                    />
                  </div>
                  <span className="font-mono text-[8px] text-[#606069] uppercase">
                    {month[0]}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg bg-[#111318] p-3.5">
            <p className="text-[11px] font-semibold text-white">
              {m.waitlist_preview_upcoming()}
            </p>
            <div className="mt-2">
              {renewals.map(({ name, amountMinor }) => (
                <UpcomingPayment
                  key={name}
                  name={name}
                  price={forecast.format(amountMinor)}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
