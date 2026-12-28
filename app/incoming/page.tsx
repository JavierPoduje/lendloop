"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { todayUtc } from "@/convex/lib/dates";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import IncomingLoanRow from "@/components/incoming/IncomingLoanRow";
import { buttonClass } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import PageHeader from "@/components/ui/PageHeader";
import Section from "@/components/ui/Section";
import Sheet from "@/components/ui/Sheet";
import SkeletonList from "@/components/ui/SkeletonList";

type Status = FunctionReturnType<typeof api.loans.incoming>[number]["status"];

// What needs the owner first, then what is out, then the history.
const groups: { title: string; statuses: Status[] }[] = [
  { title: "Waiting for you", statuses: ["requested"] },
  { title: "Out on loan", statuses: ["approved"] },
  { title: "Earlier", statuses: ["returned", "declined", "cancelled"] },
];

export default function IncomingPage() {
  const stored = useIsUserStored();
  const today = todayUtc();
  const loans = useQuery(api.loans.incoming, stored ? { today } : "skip");

  return (
    <div className="flex flex-col gap-8">
      <PageHeader title="Incoming" lead="Requests for your tools. Say yes to the ones that suit you." />
      {loans === undefined ? (
        <SkeletonList label="Loading requests" itemClassName="h-32" />
      ) : loans.length === 0 ? (
        <EmptyState
          title="No requests yet"
          action={
            <Link href="/my-listings" className={buttonClass({ size: "sm" })}>
              List a tool
            </Link>
          }
        >
          When a neighbour asks to borrow one of your tools, it shows up here for you to approve.
        </EmptyState>
      ) : (
        groups.map(({ title, statuses }) => {
          const rows = loans.filter((loan) => statuses.includes(loan.status));
          if (rows.length === 0) return null;
          return (
            <Section key={title} title={title} count={rows.length}>
              <Sheet label={title}>
                {rows.map((loan) => (
                  <IncomingLoanRow key={loan._id} loan={loan} today={today} />
                ))}
              </Sheet>
            </Section>
          );
        })
      )}
    </div>
  );
}
