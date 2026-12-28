"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import AddTool from "@/components/my-listings/AddTool";
import ListingRow from "@/components/my-listings/ListingRow";

export default function MyListingsPage() {
  const stored = useIsUserStored();
  const tools = useQuery(api.tools.mine, stored ? {} : "skip");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-stone-900">My listings</h1>
      <AddTool />

      <section className="flex flex-col gap-4">
        <h2 className="font-semibold text-stone-900">Your tools</h2>
        {tools === undefined ? (
          <ul className="flex flex-col gap-4" aria-busy="true" aria-label="Loading tools">
            {[0, 1].map((i) => (
              <li key={i} className="h-32 animate-pulse rounded-lg bg-stone-200" />
            ))}
          </ul>
        ) : tools.length === 0 ? (
          <p className="text-stone-600">You have not listed any tools yet.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {tools.map((tool) => (
              <ListingRow key={tool._id} tool={tool} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
