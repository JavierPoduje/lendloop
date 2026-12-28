"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import { relativeTime } from "@/lib/relativeTime";

type Kind = "request_notification" | "overdue_reminder";
type Status = "sent" | "failed";

const labels: Record<Kind, Record<Status, string>> = {
  request_notification: { sent: "Notification sent", failed: "Notification failed" },
  overdue_reminder: { sent: "Reminder sent", failed: "Reminder failed" },
};

export default function LoanActivity({ loanId }: { loanId: Id<"loans"> }) {
  const stored = useIsUserStored();
  const events = useQuery(api.automationEvents.byLoan, stored ? { loanId } : "skip");

  if (events === undefined) return null;
  if (events.length === 0) {
    return <p className="text-sm text-stone-600">No activity yet</p>;
  }

  return (
    <ul className="space-y-1 text-sm text-stone-700">
      {events.map((event) => (
        <li key={`${event.kind}-${event.at}`}>
          {labels[event.kind][event.status]} ·{" "}
          <time dateTime={new Date(event.at).toISOString()}>{relativeTime(event.at)}</time>
        </li>
      ))}
    </ul>
  );
}
