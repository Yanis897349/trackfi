/// <reference lib="es2023.intl" />

export function currencyFractionDigits(currency: string) {
  return (
    new Intl.NumberFormat("en", {
      style: "currency",
      currency,
    }).resolvedOptions().maximumFractionDigits ?? 2
  )
}

// An integer can be safe in minor units yet lose a cent if divided as a float.
export function decimalAmount(amountMinor: number, fractionDigits: number) {
  const digits = String(Math.abs(amountMinor)).padStart(fractionDigits + 1, "0")
  const point = digits.length - fractionDigits
  const fraction = fractionDigits ? `.${digits.slice(point)}` : ""
  return `${amountMinor < 0 ? "-" : ""}${digits.slice(0, point)}${fraction}` as `${number}`
}

export function formatMinorUnits(
  amountMinor: number,
  currency: string,
  locale: string
) {
  const formatter = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  })
  const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2
  return formatter.format(
    Number.isSafeInteger(amountMinor)
      ? decimalAmount(amountMinor, digits)
      : amountMinor / 10 ** digits
  )
}
