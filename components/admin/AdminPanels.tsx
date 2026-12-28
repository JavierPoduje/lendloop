"use client";

import type { ReactNode } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { todayUtc } from "@/convex/lib/dates";
import AdminLoanRow from "@/components/admin/AdminLoanRow";
import AdminToolRow from "@/components/admin/AdminToolRow";
import MemberRow from "@/components/admin/MemberRow";
import Section from "@/components/ui/Section";
import Sheet from "@/components/ui/Sheet";
import SkeletonList from "@/components/ui/SkeletonList";

function Panel<T>({ title, items, empty, children }: { title: string; items: T[]; empty: string; children: (item: T) => ReactNode }) {
  return (
    <Section title={title} count={items.length}>
      {items.length === 0 ? (
        <p className="text-ink-muted">{empty}</p>
      ) : (
        <Sheet label={title}>{items.map(children)}</Sheet>
      )}
    </Section>
  );
}

// Mounted only for admins, so the admin queries never run for anyone else.
export default function AdminPanels() {
  const today = todayUtc();
  const loans = useQuery(api.admin.allLoans, { today });
  const tools = useQuery(api.tools.list, { today });
  const members = useQuery(api.admin.listUsers);

  // All three at once: a panel that loads first would be pushed down when the one above it fills in.
  if (loans === undefined || tools === undefined || members === undefined) {
    return <SkeletonList label="Loading admin" count={3} itemClassName="h-20" />;
  }

  return (
    <>
      <Panel title="All loans" items={loans} empty="No loans yet.">
        {(loan) => <AdminLoanRow key={loan._id} loan={loan} today={today} />}
      </Panel>
      <Panel title="Listings" items={tools} empty="No tools listed yet.">
        {(tool) => <AdminToolRow key={tool._id} tool={tool} />}
      </Panel>
      <Panel title="Members" items={members} empty="No members yet.">
        {(member) => <MemberRow key={member._id} member={member} />}
      </Panel>
    </>
  );
}
