import type { Doc } from "@/convex/_generated/dataModel";

export type LoanStatusLabel = Doc<"loans">["status"] | "overdue";

const styles: Record<LoanStatusLabel, { label: string; className: string }> = {
  requested: { label: "Requested", className: "bg-amber-100 text-amber-900 ring-amber-300" },
  approved: { label: "Approved", className: "bg-emerald-100 text-emerald-900 ring-emerald-300" },
  declined: { label: "Declined", className: "bg-stone-200 text-stone-700 ring-stone-300" },
  cancelled: { label: "Cancelled", className: "bg-stone-200 text-stone-700 ring-stone-300" },
  returned: { label: "Returned", className: "bg-sky-100 text-sky-900 ring-sky-300" },
  overdue: { label: "Overdue", className: "bg-red-100 text-red-900 ring-red-300" },
};

export default function StatusBadge({ status }: { status: LoanStatusLabel }) {
  const { label, className } = styles[status];
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${className}`}
    >
      {label}
    </span>
  );
}
