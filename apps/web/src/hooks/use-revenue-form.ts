import { useState, type FormEvent } from "react"

import { moneyInput } from "../lib/currency"
import { m } from "../lib/i18n"

import type {
  RevenueCadence,
  RevenueCategory,
  RevenueScheduleType,
  RevenueSource,
  RevenueSourceInput,
} from "../lib/revenue"

export interface RevenueFormValues {
  amount: string
  cadence: RevenueCadence
  category: RevenueCategory
  name: string
  notes: string
  paymentAnchor: string
  scheduleType: RevenueScheduleType
}

export function useRevenueForm({
  currency,
  source,
  onSubmit,
}: {
  currency: string
  source: RevenueSource | null
  onSubmit(input: RevenueSourceInput): void
}) {
  const money = moneyInput(currency)
  const [values, setValues] = useState<RevenueFormValues>(() => ({
    amount: money.format(source?.amountMinor ?? null),
    cadence: source?.cadence ?? "monthly",
    category: source?.category ?? "salary",
    name: source?.name ?? "",
    notes: source?.notes ?? "",
    paymentAnchor: source?.nextPaymentDate ?? source?.paymentAnchor ?? "",
    scheduleType: source?.scheduleType ?? "scheduled",
  }))
  const [paymentAnchorChanged, setPaymentAnchorChanged] = useState(false)
  const [validation, setValidation] = useState("")

  function setValue<Key extends keyof RevenueFormValues>(
    key: Key,
    value: RevenueFormValues[Key]
  ) {
    setValues((current) => ({ ...current, [key]: value }))
    if (key === "paymentAnchor") setPaymentAnchorChanged(true)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amountMinor = money.parse(values.amount)
    if (
      !values.name.trim() ||
      amountMinor === null ||
      (values.scheduleType === "scheduled" && !values.paymentAnchor)
    ) {
      setValidation(
        values.scheduleType === "scheduled"
          ? m.revenue_validation_scheduled()
          : m.revenue_validation_variable()
      )
      return
    }
    setValidation("")
    onSubmit({
      name: values.name.trim(),
      amountMinor,
      scheduleType: values.scheduleType,
      cadence: values.scheduleType === "scheduled" ? values.cadence : null,
      paymentAnchor:
        values.scheduleType === "scheduled"
          ? source && !paymentAnchorChanged && values.cadence === source.cadence
            ? source.paymentAnchor
            : values.paymentAnchor
          : null,
      category: values.category,
      notes: values.notes.trim(),
    })
  }

  return { amountStep: money.step, setValue, submit, validation, values }
}

export type RevenueFormState = ReturnType<typeof useRevenueForm>
