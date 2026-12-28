import type { Doc } from "@/convex/_generated/dataModel";
import Badge, { type BadgeTone } from "@/components/ui/Badge";

export type LoanStatusLabel = Doc<"loans">["status"] | "overdue";

const statuses: Record<LoanStatusLabel, { label: string; tone: BadgeTone }> = {
  requested: { label: "Requested", tone: "honey" },
  approved: { label: "Approved", tone: "moss" },
  declined: { label: "Declined", tone: "stone" },
  cancelled: { label: "Cancelled", tone: "stone" },
  returned: { label: "Returned", tone: "dusk" },
  overdue: { label: "Overdue", tone: "brick" },
};

export default function StatusBadge({ status }: { status: LoanStatusLabel }) {
  const { label, tone } = statuses[status];
  return <Badge tone={tone}>{label}</Badge>;
}
