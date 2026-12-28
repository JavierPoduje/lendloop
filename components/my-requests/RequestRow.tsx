"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import LoanRow from "@/components/LoanRow";
import Button from "@/components/ui/Button";
import { errorMessage } from "@/lib/ui";

type Loan = FunctionReturnType<typeof api.loans.myRequests>[number];

export default function RequestRow({ loan, today }: { loan: Loan; today: string }) {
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

  const actions =
    loan.status === "requested" ? (
      <Button size="sm" onClick={onCancel} disabled={pending}>
        Cancel request
      </Button>
    ) : undefined;

  return <LoanRow loan={loan} person={loan.otherFirstName} line={`From ${loan.otherFirstName}`} today={today} heading="h2" actions={actions} error={error} />;
}
