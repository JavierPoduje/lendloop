"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import AddTool from "@/components/my-listings/AddTool";
import ListingRow from "@/components/my-listings/ListingRow";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import PageHeader from "@/components/ui/PageHeader";
import Sheet from "@/components/ui/Sheet";
import SkeletonList from "@/components/ui/SkeletonList";

export default function MyListingsPage() {
  const stored = useIsUserStored();
  const tools = useQuery(api.tools.mine, stored ? {} : "skip");
  const [adding, setAdding] = useState(false);
  // With nothing listed yet, the form is the page.
  const empty = tools?.length === 0;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="My listings"
        lead="The tools you're lending to the street."
        action={
          tools && !empty && !adding ? (
            <Button variant="primary" onClick={() => setAdding(true)}>
              <Icon name="plus" />
              Add a tool
            </Button>
          ) : undefined
        }
      />
      {(adding || empty) && <AddTool onClose={empty ? undefined : () => setAdding(false)} />}
      {tools === undefined ? (
        <SkeletonList label="Loading tools" itemClassName="h-32" />
      ) : (
        !empty && (
          <Sheet label="Your tools">
            {tools.map((tool) => (
              <ListingRow key={tool._id} tool={tool} />
            ))}
          </Sheet>
        )
      )}
    </div>
  );
}
