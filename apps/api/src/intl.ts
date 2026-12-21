import {
  currencyFractionDigits,
  formatMinorUnits,
  type Locale,
} from "@trackfi/localization"

export function intlLocale(locale: Locale) {
  return locale === "fr" ? "fr-FR" : "en-US"
}

export function formatCurrencyMinor(
  amountMinor: number,
  currency: string,
  locale: Locale
) {
  return formatMinorUnits(amountMinor, currency, intlLocale(locale))
}

export function currencyMinorUnitScale(currency: string) {
  return 10 ** currencyFractionDigits(currency)
}

export function formatDateOnlyRange(
  start: string,
  end: string,
  locale: Locale
) {
  const formatter = new Intl.DateTimeFormat(intlLocale(locale), {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })
  return `${formatter.format(dateOnly(start))}–${formatter.format(dateOnly(end))}`
}

function dateOnly(value: string) {
  return new Date(`${value}T00:00:00Z`)
}
