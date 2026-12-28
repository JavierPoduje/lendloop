"use client";

import Link from "next/link";
import { Show, SignInButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { CATEGORY_LABELS } from "@/lib/categories";
import Button, { buttonClass } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Section from "@/components/ui/Section";
import SkeletonList from "@/components/ui/SkeletonList";

export default function Home() {
  const tools = useQuery(api.tools.publicList);

  return (
    <div className="flex flex-col gap-12">
      <section className="flex max-w-[620px] flex-col items-start gap-4 sm:pt-4">
        <p className="text-meta text-ink-muted">A tool library for your street</p>
        <h1 className="font-display text-[34px] leading-[38px] font-semibold tracking-[-0.02em] text-ink sm:text-display">
          Borrow what you need.
          <br />
          Lend what you don&apos;t.
        </h1>
        <p className="text-lead text-ink-muted">
          List the drill you use twice a year. Borrow the ladder you need once. Everyone here is a neighbour.
        </p>
        <Show
          when="signed-out"
          fallback={
            <Link href="/tools" className={buttonClass({ variant: "primary" })}>
              Browse tools
            </Link>
          }
        >
          <SignInButton>
            <Button variant="primary">Sign in to lend or borrow</Button>
          </SignInButton>
        </Show>
      </section>

      <Section title="On the shelf right now" count={tools?.length}>
        {tools === undefined ? (
          <SkeletonList label="Loading tools" count={4} layout="grid" itemClassName="h-16" />
        ) : tools.length === 0 ? (
          <EmptyState title="Nothing on the shelf right now">Everything is out on loan, or nothing is listed yet. Have something you&apos;d happily lend?</EmptyState>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {tools.map((tool) => (
              <li key={tool._id} className="flex flex-col gap-0.5 rounded-lg border border-line bg-surface px-5 py-4">
                <span className="text-item text-ink">{tool.name}</span>
                <span className="text-meta text-ink-muted">{CATEGORY_LABELS[tool.category]}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
