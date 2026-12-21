import { useState, type FormEvent } from "react"

import { moneyInput } from "../lib/currency"
import { m } from "../lib/i18n"

import type {
  Subscription,
  SubscriptionCadence,
  SubscriptionCategory,
  SubscriptionInput,
} from "../lib/subscriptions"

interface SubscriptionFormValues {
  amount: string
  billingAnchor: string
  cadence: SubscriptionCadence
  category: SubscriptionCategory
  name: string
  notes: string
  websiteUrl: string
}

export function useSubscriptionForm({
  currency,
  subscription,
  onSubmit,
}: {
  currency: string
  subscription: Subscription | null
  onSubmit(input: SubscriptionInput): void
}) {
  const money = moneyInput(currency)
  const [values, setValues] = useState<SubscriptionFormValues>(() => ({
    amount: money.format(subscription?.amountMinor ?? null),
    billingAnchor: subscription?.nextRenewalDate ?? "",
    cadence: subscription?.cadence ?? "monthly",
    category: subscription?.category ?? "software",
    name: subscription?.name ?? "",
    notes: subscription?.notes ?? "",
    websiteUrl: subscription?.websiteUrl ?? "",
  }))
  const [billingAnchorChanged, setBillingAnchorChanged] = useState(false)
  const [validation, setValidation] = useState("")

  function setValue<Key extends keyof SubscriptionFormValues>(
    key: Key,
    value: SubscriptionFormValues[Key]
  ) {
    setValues((current) => ({ ...current, [key]: value }))
    if (key === "billingAnchor") setBillingAnchorChanged(true)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amountMinor = money.parse(values.amount)
    if (!values.name.trim() || !values.billingAnchor || amountMinor === null) {
      setValidation(m.subscriptions_validation())
      return
    }
    setValidation("")
    onSubmit({
      name: values.name.trim(),
      amountMinor,
      cadence: values.cadence,
      billingAnchor:
        subscription &&
        !billingAnchorChanged &&
        values.cadence === subscription.cadence
          ? subscription.billingAnchor
          : values.billingAnchor,
      category: values.category,
      websiteUrl: values.websiteUrl.trim(),
      notes: values.notes.trim(),
    })
  }

  return { amountStep: money.step, setValue, submit, validation, values }
}
