import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/_generated/api";
import LoanRow from "@/components/LoanRow";

type Loan = FunctionReturnType<typeof api.admin.allLoans>[number];

export default function AdminLoanRow({ loan, today }: { loan: Loan; today: string }) {
  return (
    <LoanRow
      loan={loan}
      person={loan.borrowerFirstName}
      line={`${loan.borrowerFirstName} from ${loan.ownerFirstName}`}
      today={today}
      showDays={false}
    />
  );
}
