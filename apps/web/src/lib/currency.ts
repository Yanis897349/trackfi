import {
  currencyFractionDigits,
  decimalAmount,
  formatMinorUnits,
} from "@trackfi/localization"

import { intlLocale } from "./i18n"

export function currencySymbol(currency: string) {
  return (
    new Intl.NumberFormat(intlLocale(), {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
    })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value ?? currency
  )
}

export function formatCompactMoney(amountMinor: number, currency: string) {
  const fractionDigits = currencyFractionDigits(currency)
  return new Intl.NumberFormat(intlLocale(), {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amountMinor / 10 ** fractionDigits)
}

export function formatMoney(amountMinor: number, currency: string) {
  return formatMinorUnits(amountMinor, currency, intlLocale())
}

export function formatSignedMoney(amountMinor: number, currency: string) {
  if (amountMinor === 0) return formatMoney(0, currency)
  return `${amountMinor > 0 ? "+" : "−"}${formatMoney(
    Math.abs(amountMinor),
    currency
  )}`
}

export function formatSignedPercent(value: number, fractionDigits = 1) {
  const sign = value > 0 ? "+" : value < 0 ? "−" : ""
  return `${sign}${Math.abs(value).toFixed(fractionDigits)}%`
}

export function moneyInput(currency: string) {
  const digits = currencyFractionDigits(currency)
  return {
    step: 1 / 10 ** digits,
    format(amountMinor: number | null) {
      return amountMinor === null ? "" : decimalAmount(amountMinor, digits)
    },
    parse(value: string) {
      const match = /^(\d*)(?:\.(\d*))?$/.exec(value.trim())
      if (!match) return null
      const [, whole = "", fraction = ""] = match
      if (/[1-9]/.test(fraction.slice(digits))) return null
      const minor = Number(
        whole + fraction.slice(0, digits).padEnd(digits, "0")
      )
      return Number.isSafeInteger(minor) && minor > 0 ? minor : null
    },
  }
}
