"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import Icon from "@/components/ui/Icon";
import { relativeTime } from "@/lib/relativeTime";

type Kind = "request_notification" | "overdue_reminder";
type Status = "sent" | "failed";
type Event = { kind: Kind; status: Status; at: number };

const labels: Record<Kind, Record<Status, string>> = {
  request_notification: { sent: "Notification sent", failed: "Notification failed" },
  overdue_reminder: { sent: "Reminder sent", failed: "Reminder failed" },
};

function EventLine({ event }: { event: Event }) {
  return (
    <>
      <span className={event.status === "failed" ? "font-semibold text-brick-ink" : undefined}>{labels[event.kind][event.status]}</span>
      {" · "}
      <time dateTime={new Date(event.at).toISOString()}>{relativeTime(event.at)}</time>
    </>
  );
}

// The latest automation event for a loan; earlier ones sit behind a disclosure. Events arrive newest first.
export default function LoanActivity({ loanId }: { loanId: Id<"loans"> }) {
  const stored = useIsUserStored();
  const events = useQuery(api.automationEvents.byLoan, stored ? { loanId } : "skip");

  // Hold the line while loading, so rows below don't jump down when it arrives.
  if (events === undefined) return <span aria-hidden="true" className="block h-lh text-meta" />;
  if (events.length === 0) return null;
  const [latest, ...earlier] = events;

  if (earlier.length === 0) {
    return (
      <p className="text-meta text-ink-muted">
        <EventLine event={latest} />
      </p>
    );
  }

  return (
    <details className="group text-meta text-ink-muted">
      {/* Plain inline text, so on narrow screens it wraps between words rather than squeezing into columns. */}
      <summary className="list-none rounded-sm [&::-webkit-details-marker]:hidden">
        <EventLine event={latest} /> ·{" "}
        <span className="whitespace-nowrap">
          {earlier.length} earlier
          <Icon name="chevron" className="ml-1.5 inline-block size-3.5 align-[-2px] transition-transform group-open:rotate-180 motion-reduce:transition-none" />
        </span>
      </summary>
      <ol className="mt-2 flex flex-col gap-1 border-l border-line pl-3.5">
        {earlier.map((event) => (
          <li key={`${event.kind}-${event.at}`}>
            <EventLine event={event} />
          </li>
        ))}
      </ol>
    </details>
  );
}
