"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import LoanActivity from "@/components/LoanActivity";
import StatusBadge from "@/components/StatusBadge";
import { errorMessage, primaryButton, secondaryButton } from "@/lib/ui";

type Loan = FunctionReturnType<typeof api.loans.incoming>[number];

export default function IncomingLoanRow({ loan }: { loan: Loan }) {
  const approve = useMutation(api.loans.approve);
  const decline = useMutation(api.loans.decline);
  const markReturned = useMutation(api.loans.markReturned);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: (args: { loanId: Id<"loans"> }) => Promise<unknown>) {
    setPending(true);
    setError(null);
    try {
      await action({ loanId: loan._id });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold text-stone-900">{loan.toolName}</h2>
          <p className="text-sm text-stone-600">
            requested by {loan.otherFirstName} · {loan.startDate} to {loan.endDate}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={loan.status} />
          {loan.overdue && <StatusBadge status="overdue" />}
        </div>
      </div>
      {loan.status === "requested" && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => run(approve)} disabled={pending} className={primaryButton}>
            Approve
          </button>
          <button type="button" onClick={() => run(decline)} disabled={pending} className={secondaryButton}>
            Decline
          </button>
        </div>
      )}
      {loan.status === "approved" && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => run(markReturned)} disabled={pending} className={primaryButton}>
            Mark returned
          </button>
        </div>
      )}
      {error && (
        <p role="status" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <LoanActivity loanId={loan._id} />
    </li>
  );
}
