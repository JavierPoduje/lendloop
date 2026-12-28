import type { ReactNode } from "react";

// An h2 with an optional count beside it ("Waiting for you 2"), then its content.
export default function Section({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <header className="flex items-baseline gap-2">
        <h2 className="font-display text-heading text-ink">{title}</h2>
        {count !== undefined && <span className="text-meta font-semibold text-ink-muted">{count}</span>}
      </header>
      {children}
    </section>
  );
}
