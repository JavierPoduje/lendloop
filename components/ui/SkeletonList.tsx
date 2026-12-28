// Placeholders in the shape of what is loading. The pulse stops under reduced motion.
// "list" draws a Sheet whose rows mirror a loan row (avatar, title, details, badge, activity), so the swap doesn't move anything.
const pulse = "animate-pulse rounded-pill bg-surface-sunken motion-reduce:animate-none";

// One bar sitting on a line of the given text style, so it takes that line's real height.
function Bar({ text, width }: { text: string; width: string }) {
  return (
    <span className={`flex h-lh items-center ${text}`}>
      <span className={`h-[0.7lh] ${width} ${pulse}`} />
    </span>
  );
}

export default function SkeletonList({
  label,
  count = 2,
  layout = "list",
  itemClassName = "h-24",
}: {
  label: string;
  count?: number;
  layout?: "list" | "grid";
  /** Grid only: the height of each card. */
  itemClassName?: string;
}) {
  const items = Array.from({ length: count }, (_, i) => i);

  if (layout === "grid") {
    return (
      <ul aria-busy="true" aria-label={label} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <li key={i} className={`animate-pulse rounded-lg bg-surface-sunken motion-reduce:animate-none ${itemClassName}`} />
        ))}
      </ul>
    );
  }

  return (
    <ul aria-busy="true" aria-label={label} className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface shadow-rest">
      {items.map((i) => (
        <li key={i} aria-hidden="true" className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-5 sm:grid-cols-[auto_1fr_auto]">
          <span className={`size-avatar ${pulse}`} />
          <span className="flex flex-col gap-0.5">
            <Bar text="text-item" width="w-36" />
            <Bar text="text-meta" width="w-64 max-w-full" />
            {/* On phones the details line wraps to two. */}
            <span className="sm:hidden">
              <Bar text="text-meta" width="w-40" />
            </span>
          </span>
          <span className={`col-start-2 h-6 w-20 sm:col-start-3 sm:row-start-1 ${pulse}`} />
          <span className="col-[2/-1]">
            <Bar text="text-meta" width="w-44" />
          </span>
        </li>
      ))}
    </ul>
  );
}
