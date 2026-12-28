"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import LoanActivity from "@/components/LoanActivity";
import StatusBadge from "@/components/StatusBadge";
import { errorMessage, secondaryButton } from "@/lib/ui";

type Loan = FunctionReturnType<typeof api.loans.myRequests>[number];

export default function RequestRow({ loan }: { loan: Loan }) {
  const cancel = useMutation(api.loans.cancel);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onCancel() {
    setPending(true);
    setError(null);
    try {
      await cancel({ loanId: loan._id });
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
            from {loan.otherFirstName} · {loan.startDate} to {loan.endDate}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={loan.status} />
          {loan.overdue && <StatusBadge status="overdue" />}
        </div>
      </div>
      {loan.status === "requested" && (
        <button type="button" onClick={onCancel} disabled={pending} className={`w-fit ${secondaryButton}`}>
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
