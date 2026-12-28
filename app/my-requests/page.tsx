"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { todayUtc } from "@/convex/lib/dates";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import RequestRow from "@/components/my-requests/RequestRow";
import { buttonClass } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import PageHeader from "@/components/ui/PageHeader";
import Sheet from "@/components/ui/Sheet";
import SkeletonList from "@/components/ui/SkeletonList";

export default function MyRequestsPage() {
  const stored = useIsUserStored();
  const today = todayUtc();
  const loans = useQuery(api.loans.myRequests, stored ? { today } : "skip");

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="My requests" lead="Things you've asked to borrow, and where they stand." />
      {loans === undefined ? (
        <SkeletonList label="Loading requests" itemClassName="h-32" />
      ) : loans.length === 0 ? (
        <EmptyState
          title="You haven't asked for anything yet"
          action={
            <Link href="/tools" className={buttonClass({ size: "sm" })}>
              Browse tools
            </Link>
          }
        >
          Find something on the shelf and pick the days you need it.
        </EmptyState>
      ) : (
        <Sheet label="Your requests">
          {loans.map((loan) => (
            <RequestRow key={loan._id} loan={loan} today={today} />
          ))}
        </Sheet>
      )}
    </div>
  );
}
