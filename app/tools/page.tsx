"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { todayUtc } from "@/convex/lib/dates";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import CategoryFilter, { type Category } from "@/components/tools/CategoryFilter";
import ToolCard from "@/components/tools/ToolCard";

export default function ToolsPage() {
  const stored = useIsUserStored();
  const [category, setCategory] = useState<Category | undefined>(undefined);
  const tools = useQuery(api.tools.list, stored ? { category, today: todayUtc() } : "skip");

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-semibold text-stone-900">Tools</h1>
        <CategoryFilter value={category} onChange={setCategory} />
      </header>

      {tools === undefined ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading tools">
          {[0, 1, 2].map((i) => (
            <li key={i} className="h-48 animate-pulse rounded-lg bg-stone-200" />
          ))}
        </ul>
      ) : tools.length === 0 ? (
        <p className="text-stone-600">No tools listed yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <ToolCard key={tool._id} tool={tool} />
          ))}
        </ul>
      )}
    </div>
  );
}
