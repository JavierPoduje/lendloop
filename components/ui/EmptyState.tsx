import type { ReactNode } from "react";

// What will appear here, and the one next step. Two sentences at most.
export default function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border-[1.5px] border-dashed border-line p-8">
      <p className="text-item text-ink">{title}</p>
      <p className="max-w-[46ch] text-body text-ink-muted">{children}</p>
      {action}
    </div>
  );
}
