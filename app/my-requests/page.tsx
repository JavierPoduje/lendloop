"use client";

import { useState } from "react";
import { ConvexError } from "convex/values";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { todayUtc } from "@/convex/lib/dates";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import LoanActivity from "@/components/LoanActivity";
import StatusBadge from "@/components/StatusBadge";

const focusRing =
  "rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2";

type Loan = FunctionReturnType<typeof api.loans.myRequests>[number];

function RequestRow({ loan }: { loan: Loan }) {
  const cancel = useMutation(api.loans.cancel);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onCancel() {
    setPending(true);
    setError(null);
    try {
      await cancel({ loanId: loan._id });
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
            from {loan.otherFirstName} · {loan.startDate} to {loan.endDate}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={loan.status} />
          {loan.overdue && <StatusBadge status="overdue" />}
        </div>
      </div>
      {loan.status === "requested" && (
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className={`w-fit border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-60 ${focusRing}`}
        >
          Cancel request
        </button>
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

export default function MyRequestsPage() {
  const stored = useIsUserStored();
  const loans = useQuery(api.loans.myRequests, stored ? { today: todayUtc() } : "skip");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-stone-900">My requests</h1>
      {loans === undefined ? (
        <ul className="flex flex-col gap-4" aria-busy="true" aria-label="Loading requests">
          {[0, 1].map((i) => (
            <li key={i} className="h-32 animate-pulse rounded-lg bg-stone-200" />
          ))}
        </ul>
      ) : loans.length === 0 ? (
        <p className="text-stone-600">You have not requested any tools yet.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {loans.map((loan) => (
            <RequestRow key={loan._id} loan={loan} />
          ))}
        </ul>
      )}
    </div>
  );
}
