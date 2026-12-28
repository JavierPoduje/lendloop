import type { ReactNode } from "react";

// The page's one h1, a one-line lead, and an optional action or filter on the right.
export default function PageHeader({ title, lead, action }: { title: string; lead: string; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-title text-ink">{title}</h1>
        <p className="text-lead text-ink-muted">{lead}</p>
      </div>
      {action}
    </header>
  );
}
