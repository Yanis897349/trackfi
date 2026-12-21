import { fireEvent, render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import type { Subscription } from "../lib/subscriptions"
import { SubscriptionForm } from "./subscription-form"

const subscription: Subscription = {
  id: "subscription-id",
  name: "Design software",
  amountMinor: 1000,
  cadence: "monthly",
  billingAnchor: "2024-01-30",
  nextRenewalDate: "2024-02-29",
  category: "software",
  websiteUrl: "https://example.com",
  notes: null,
  status: "active",
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z",
}

describe("SubscriptionForm", () => {
  it("starts a new cadence from the date shown in the form", async () => {
    const onSubmit = vi.fn()
    const { container } = render(
      <SubscriptionForm
        currency="EUR"
        subscription={subscription}
        error=""
        onSubmit={onSubmit}
      />
    )
    fireEvent.click(screen.getByLabelText("Cadence"))
    const yearly = await screen.findByRole("option", { name: "Yearly" })
    fireEvent.pointerDown(yearly, { pointerType: "mouse" })
    fireEvent.click(yearly)
    fireEvent.submit(container.querySelector("form")!)
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        billingAnchor: "2024-02-29",
        cadence: "yearly",
      })
    )
  })

  it("preserves exact minor units and rejects fractional cents", () => {
    const onSubmit = vi.fn()
    const amountMinor = 9_007_199_254_740_990
    const { container } = render(
      <SubscriptionForm
        currency="EUR"
        subscription={{ ...subscription, amountMinor }}
        error=""
        onSubmit={onSubmit}
      />
    )
    const amount = screen.getByLabelText("Amount (EUR)")
    const form = container.querySelector("form")!
    fireEvent.submit(form)
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ amountMinor })
    )
    fireEvent.change(amount, { target: { value: "1.005" } })
    fireEvent.submit(form)
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it("preserves the original renewal anchor until the billing date is edited", () => {
    const onSubmit = vi.fn()
    const { container } = render(
      <SubscriptionForm
        currency="EUR"
        subscription={subscription}
        error=""
        onSubmit={onSubmit}
      />
    )
    const form = container.querySelector("form")!

    expect(screen.getByLabelText("Cadence")).toHaveTextContent("Monthly")
    expect(screen.getByLabelText("Category")).toHaveTextContent("Software")

    fireEvent.submit(form)
    expect(onSubmit).toHaveBeenLastCalledWith(
      expect.objectContaining({ billingAnchor: "2024-01-30" })
    )

    fireEvent.click(screen.getByLabelText("Next billing date"))
    fireEvent.click(screen.getByRole("button", { name: /February 15th/ }))
    fireEvent.submit(form)
    expect(onSubmit).toHaveBeenLastCalledWith(
      expect.objectContaining({ billingAnchor: "2024-02-15" })
    )
  })
})
