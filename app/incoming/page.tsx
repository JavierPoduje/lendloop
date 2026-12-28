"use client";

import { useState } from "react";
import { ConvexError } from "convex/values";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { todayUtc } from "@/convex/lib/dates";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import LoanActivity from "@/components/LoanActivity";
import StatusBadge from "@/components/StatusBadge";

const focusRing =
  "rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2";
const primaryButton = `bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60 ${focusRing}`;
const secondaryButton = `border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-60 ${focusRing}`;

type Loan = FunctionReturnType<typeof api.loans.incoming>[number];

function LoanRow({ loan }: { loan: Loan }) {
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
      setError(err instanceof ConvexError ? String(err.data) : "Something went wrong");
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

export default function IncomingPage() {
  const stored = useIsUserStored();
  const loans = useQuery(api.loans.incoming, stored ? { today: todayUtc() } : "skip");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-stone-900">Incoming</h1>
      {loans === undefined ? (
        <ul className="flex flex-col gap-4" aria-busy="true" aria-label="Loading requests">
          {[0, 1].map((i) => (
            <li key={i} className="h-32 animate-pulse rounded-lg bg-stone-200" />
          ))}
        </ul>
      ) : loans.length === 0 ? (
        <p className="text-stone-600">No requests for your tools yet.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {loans.map((loan) => (
            <LoanRow key={loan._id} loan={loan} />
          ))}
        </ul>
      )}
    </div>
  );
}
