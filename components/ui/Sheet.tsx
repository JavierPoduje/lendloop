import type { ReactNode } from "react";

// One surface holding a list, rows split by hairlines. Children are the <li> rows.
export default function Sheet({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface shadow-rest">
      {children}
    </ul>
  );
}
