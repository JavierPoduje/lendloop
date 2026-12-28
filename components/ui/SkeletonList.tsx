// Placeholder blocks in the shape of what is loading. The pulse stops under reduced motion.
export default function SkeletonList({
  label,
  count = 2,
  layout = "list",
  itemClassName = "h-24",
}: {
  label: string;
  count?: number;
  layout?: "list" | "grid";
  itemClassName?: string;
}) {
  return (
    <ul
      aria-busy="true"
      aria-label={label}
      className={layout === "grid" ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col gap-4"}
    >
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className={`animate-pulse rounded-lg bg-surface-sunken motion-reduce:animate-none ${itemClassName}`} />
      ))}
    </ul>
  );
}
