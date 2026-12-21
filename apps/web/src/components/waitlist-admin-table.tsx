import { Badge } from "@trackfi/ui/components/badge"
import { Button } from "@trackfi/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@trackfi/ui/components/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@trackfi/ui/components/table"

import { formatDate } from "../lib/date"
import type { WaitlistEntry, WaitlistStatus } from "../lib/waitlist"
import { WaitlistAdminTableSkeleton } from "./waitlist-admin-table-skeleton"
import { m } from "../lib/i18n"
import { statusLabel } from "../lib/labels"

interface WaitlistAdminTableProps {
  entries: WaitlistEntry[]
  invitationPending: boolean
  isLoading: boolean
  isLoadingVisible: boolean
  onInvitation: (input: { action: "approve" | "resend"; id: string }) => void
}

export function WaitlistAdminTable({
  entries,
  invitationPending,
  isLoading,
  isLoadingVisible,
  onInvitation,
}: WaitlistAdminTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{m.admin_waitlist_emails()}</CardTitle>
      </CardHeader>
      <CardContent className="px-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{m.admin_email()}</TableHead>
              <TableHead>{m.admin_joined()}</TableHead>
              <TableHead>{m.common_status()}</TableHead>
              <TableHead>{m.admin_invitation()}</TableHead>
              <TableHead>
                <span className="sr-only">{m.common_actions()}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody
            aria-busy={isLoadingVisible || undefined}
            aria-hidden={isLoading && !isLoadingVisible ? true : undefined}
            className={isLoading && !isLoadingVisible ? "invisible" : undefined}
          >
            {isLoading ? (
              <WaitlistAdminTableSkeleton />
            ) : entries.length ? (
              entries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell className="font-medium">{entry.email}</TableCell>
                  <TableCell>{formatDate(entry.created_at)}</TableCell>
                  <TableCell>
                    <StatusBadge status={entry.status} />
                  </TableCell>
                  <TableCell>
                    {deliveryLabel(entry.invite_delivery_status)}
                  </TableCell>
                  <TableCell className="text-right">
                    {entry.status !== "registered" && (
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          entry.status === "pending" ? "default" : "outline"
                        }
                        disabled={invitationPending}
                        onClick={() =>
                          onInvitation({
                            id: entry.id,
                            action:
                              entry.status === "pending" ? "approve" : "resend",
                          })
                        }
                      >
                        {entry.status === "pending"
                          ? m.admin_approve()
                          : m.admin_resend_invite()}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center">
                  {m.admin_no_entries()}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function StatusBadge({ status }: { status: WaitlistStatus }) {
  return (
    <Badge variant={status === "pending" ? "secondary" : "outline"}>
      {statusLabel(status)}
    </Badge>
  )
}

function deliveryLabel(value: WaitlistEntry["invite_delivery_status"]) {
  const labels = {
    not_sent: m.admin_delivery_not_sent,
    sending: m.admin_delivery_sending,
    sent: m.admin_delivery_sent,
    failed: m.admin_delivery_failed,
  }
  return labels[value]?.() ?? m.common_unknown()
}
