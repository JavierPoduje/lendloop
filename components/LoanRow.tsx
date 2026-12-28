import type { ReactNode } from "react";
import type { Id } from "@/convex/_generated/dataModel";
import LoanActivity from "@/components/LoanActivity";
import StatusBadge, { type LoanStatusLabel } from "@/components/StatusBadge";
import Avatar from "@/components/ui/Avatar";
import DateRange from "@/components/ui/DateRange";
import Notice from "@/components/ui/Notice";

// One loan in a Sheet: the other person, the tool, who and when, the status, then actions and activity.
export default function LoanRow({
  loan,
  person,
  line,
  today,
  showDays = true,
  heading: Heading = "h3",
  actions,
  error,
}: {
  loan: { _id: Id<"loans">; toolName: string; startDate: string; endDate: string; status: LoanStatusLabel; overdue: boolean };
  person: string;
  line: string;
  today: string;
  showDays?: boolean;
  /** h2 where the list sits straight under the page's h1, h3 under a section heading. */
  heading?: "h2" | "h3";
  actions?: ReactNode;
  error?: string | null;
}) {
  return (
    <li className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-5 sm:grid-cols-[auto_1fr_auto]">
      <Avatar name={person} seed={person} />
      <div className="flex min-w-0 flex-col gap-0.5">
        <Heading className="text-item text-ink">{loan.toolName}</Heading>
        <p className="text-meta text-ink-muted">
          {line} · <DateRange start={loan.startDate} end={loan.endDate} today={today} showDays={showDays} />
        </p>
      </div>
      <div className="col-start-2 flex flex-wrap gap-1.5 sm:col-start-3 sm:row-start-1 sm:justify-end">
        <StatusBadge status={loan.status} />
        {loan.overdue && <StatusBadge status="overdue" />}
      </div>
      <div className="col-[2/-1] flex flex-wrap items-center justify-between gap-x-4 gap-y-2 empty:hidden">
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        <LoanActivity loanId={loan._id} />
      </div>
      {error && (
        <div className="col-[2/-1]">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
    </li>
  );
}
