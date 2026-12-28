import type { ReactNode } from "react";

// Each tone has one meaning: moss good to go, honey waiting, brick needs attention, dusk settled, stone closed.
export type BadgeTone = "moss" | "honey" | "brick" | "dusk" | "stone";

const tones: Record<BadgeTone, string> = {
  moss: "bg-moss-tint text-moss-ink",
  honey: "bg-honey-tint text-honey-ink",
  brick: "bg-brick-tint text-brick-ink",
  dusk: "bg-dusk-tint text-dusk-ink",
  stone: "bg-stone-tint text-stone-ink",
};

// A pill with a dot and words. The words carry the meaning; the tone only repeats it.
export default function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-pill px-2.5 text-meta font-semibold ${tones[tone]}`}>
      <span aria-hidden="true" className="size-1.5 rounded-pill bg-current opacity-80" />
      {children}
    </span>
  );
}
