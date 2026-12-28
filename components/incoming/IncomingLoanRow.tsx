"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import LoanRow from "@/components/LoanRow";
import Button from "@/components/ui/Button";
import { errorMessage } from "@/lib/ui";

type Loan = FunctionReturnType<typeof api.loans.incoming>[number];

const lines: Record<Loan["status"], (name: string) => string> = {
  requested: (name) => `${name} wants to borrow it`,
  approved: (name) => `With ${name}`,
  returned: (name) => `${name} borrowed it`,
  declined: (name) => `${name} asked for it`,
  cancelled: (name) => `${name} asked for it`,
};

export default function IncomingLoanRow({ loan, today }: { loan: Loan; today: string }) {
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

  const actions =
    loan.status === "requested" ? (
      <>
        <Button variant="primary" size="sm" onClick={() => run(approve)} disabled={pending}>
          Approve
        </Button>
        <Button size="sm" onClick={() => run(decline)} disabled={pending}>
          Decline
        </Button>
      </>
    ) : loan.status === "approved" ? (
      <Button variant="primary" size="sm" onClick={() => run(markReturned)} disabled={pending}>
        Mark returned
      </Button>
    ) : undefined;

  return <LoanRow loan={loan} person={loan.otherFirstName} line={lines[loan.status](loan.otherFirstName)} today={today} actions={actions} error={error} />;
}
