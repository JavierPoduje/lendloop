const tints = [
  "bg-honey-tint text-honey-ink",
  "bg-moss-tint text-moss-ink",
  "bg-dusk-tint text-dusk-ink",
  "bg-stone-tint text-stone-ink",
];

// The same seed (a user id) always gets the same tint, so a neighbour keeps their colour everywhere.
export function tintFor(seed: string): number {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(hash) % tints.length;
}

// Decorative: the name is always written next to it.
export default function Avatar({ name, seed, size = "md" }: { name: string; seed: string; size?: "md" | "sm" }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-grid shrink-0 place-items-center rounded-pill font-display font-semibold ${
        size === "md" ? "size-avatar text-sm" : "size-6 text-xs"
      } ${tints[tintFor(seed)]}`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
