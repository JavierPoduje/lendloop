"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { todayUtc } from "@/convex/lib/dates";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import RequestRow from "@/components/my-requests/RequestRow";

export default function MyRequestsPage() {
  const stored = useIsUserStored();
  const loans = useQuery(api.loans.myRequests, stored ? { today: todayUtc() } : "skip");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-stone-900">My requests</h1>
      {loans === undefined ? (
        <ul className="flex flex-col gap-4" aria-busy="true" aria-label="Loading requests">
          {[0, 1].map((i) => (
            <li key={i} className="h-32 animate-pulse rounded-lg bg-stone-200" />
          ))}
        </ul>
      ) : loans.length === 0 ? (
        <p className="text-stone-600">You have not requested any tools yet.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {loans.map((loan) => (
            <RequestRow key={loan._id} loan={loan} />
          ))}
        </ul>
      )}
    </div>
  );
}
