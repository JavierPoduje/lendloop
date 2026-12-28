"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { todayUtc } from "@/convex/lib/dates";
import { CATEGORY_LABELS } from "@/lib/categories";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import CategoryFilter, { type Category } from "@/components/tools/CategoryFilter";
import ToolCard from "@/components/tools/ToolCard";
import { buttonClass } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import SkeletonList from "@/components/ui/SkeletonList";

export default function ToolsPage() {
  const stored = useIsUserStored();
  const today = todayUtc();
  const [category, setCategory] = useState<Category | undefined>(undefined);
  const tools = useQuery(api.tools.list, stored ? { category, today } : "skip");

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Tools" lead="What your neighbours are happy to lend." action={<CategoryFilter value={category} onChange={setCategory} />} />

      {tools === undefined ? (
        <SkeletonList label="Loading tools" count={3} layout="grid" itemClassName="h-56" />
      ) : tools.length === 0 ? (
        <EmptyState
          title={category ? `Nothing in ${CATEGORY_LABELS[category]} yet` : "Nothing on the shelf yet"}
          action={
            <Link href="/my-listings" className={buttonClass({ variant: "primary", size: "sm" })}>
              <Icon name="plus" />
              Add a tool
            </Link>
          }
        >
          {category
            ? "Try another category, or list something of yours that fits."
            : "Be the first on your street: list something you'd happily lend."}
        </EmptyState>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <ToolCard key={tool._id} tool={tool} today={today} />
          ))}
        </ul>
      )}
    </div>
  );
}
