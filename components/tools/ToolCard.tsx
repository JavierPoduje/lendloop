import Link from "next/link";
import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/_generated/api";
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/lib/categories";
import { formatDate } from "@/lib/formatDate";
import RequestForm from "@/components/tools/RequestForm";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import { buttonClass } from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";

type Tool = FunctionReturnType<typeof api.tools.list>[number];

function Availability({ onLoanUntil, today }: { onLoanUntil: string | null; today: string }) {
  if (!onLoanUntil) return <Badge tone="moss">Available</Badge>;
  // The spec's two states; an overdue loan adds its own badge rather than replacing "On loan until".
  return (
    <>
      <Badge tone="honey">On loan until {formatDate(onLoanUntil, today, { weekday: false })}</Badge>
      {onLoanUntil < today && <Badge tone="brick">Overdue</Badge>}
    </>
  );
}

export default function ToolCard({ tool, today }: { tool: Tool; today: string }) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-5 shadow-rest transition-shadow hover:shadow-lift has-[form]:shadow-lift motion-reduce:transition-none">
      <header className="flex flex-col gap-0.5">
        <p className="text-meta text-ink-muted">
          {CATEGORY_LABELS[tool.category]} · {CONDITION_LABELS[tool.condition]}
        </p>
        <h2 className="text-item text-ink">{tool.name}</h2>
      </header>
      <p className="line-clamp-2 text-ink-muted">{tool.description}</p>
      <p className="flex flex-wrap items-center gap-2 text-meta text-ink-muted">
        <Avatar name={tool.ownerFirstName} seed={tool.ownerFirstName} size="sm" />
        <span>{tool.isMine ? "You" : tool.ownerFirstName}</span>
        {tool.ownerTrusted && (
          <>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-semibold text-moss-ink">
              <Icon name="seal" className="size-3.5" />
              Trusted Lender
            </span>
          </>
        )}
      </p>
      <div className="flex flex-wrap gap-1.5">
        <Availability onLoanUntil={tool.onLoanUntil} today={today} />
      </div>
      {tool.isMine ? (
        <footer className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3">
          <span className="text-meta text-ink-muted">Your tool</span>
          <Link href="/my-listings" className={buttonClass({ variant: "quiet", size: "sm" })}>
            Manage
          </Link>
        </footer>
      ) : (
        <RequestForm toolId={tool._id} owner={tool.ownerFirstName} today={today} />
      )}
    </li>
  );
}
