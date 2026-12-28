import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/_generated/api";
import LoanActivity from "@/components/LoanActivity";
import StatusBadge from "@/components/StatusBadge";

type Loan = FunctionReturnType<typeof api.admin.allLoans>[number];

export default function AdminLoanRow({ loan }: { loan: Loan }) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-stone-900">{loan.toolName}</h3>
          <p className="text-sm text-stone-600">
            {loan.borrowerFirstName} from {loan.ownerFirstName} · {loan.startDate} to {loan.endDate}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={loan.status} />
          {loan.overdue && <StatusBadge status="overdue" />}
        </div>
      </div>
      <LoanActivity loanId={loan._id} />
    </li>
  );
}
