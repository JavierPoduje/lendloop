"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import AdminPanels from "@/components/admin/AdminPanels";

export default function AdminPage() {
  const stored = useIsUserStored();
  const me = useQuery(api.users.me, stored ? {} : "skip");

  if (me === undefined) {
    return <div className="h-32 animate-pulse rounded-lg bg-stone-200" aria-busy="true" aria-label="Loading" />;
  }

  if (me?.role !== "admin") {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-4">
        <h1 className="text-lg font-semibold text-stone-900">Not authorized</h1>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-stone-900">Admin</h1>
      <AdminPanels />
    </div>
  );
}
