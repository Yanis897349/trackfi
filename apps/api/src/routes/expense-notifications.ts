import { enqueueNotificationDeliveries } from "../notification-delivery"
import { evaluateExpenseBudgetNotifications } from "../notification-evaluation"
import type { AppContext } from "../types"

// The mutation has committed. Keep alerts immediately visible when possible.
// Scheduled reconciliation revisits budgets if D1 or the queue is unavailable.
export async function evaluateAndQueueNotifications(
  context: AppContext,
  userId: string
) {
  try {
    const pending = await evaluateExpenseBudgetNotifications(
      context.env,
      userId
    )
    if (pending.length) {
      context.executionCtx.waitUntil(
        enqueueNotificationDeliveries(context.env, pending)
      )
    }
  } catch {
    console.error("Budget alert evaluation failed after an expense update")
  }
}
