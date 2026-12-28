"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import AdminPanels from "@/components/admin/AdminPanels";
import PageHeader from "@/components/ui/PageHeader";
import SkeletonList from "@/components/ui/SkeletonList";

export default function AdminPage() {
  const stored = useIsUserStored();
  const me = useQuery(api.users.me, stored ? {} : "skip");

  if (me === undefined) {
    return <SkeletonList label="Loading" count={1} itemClassName="h-32" />;
  }

  if (me?.role !== "admin") {
    return <PageHeader title="Not authorized" lead="This page is for the people who look after LendLoop. Everything else is in the menu above." />;
  }

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Admin" lead="Everything on LendLoop, for keeping the street friendly." />
      <AdminPanels />
    </div>
  );
}
