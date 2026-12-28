"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { todayUtc } from "@/convex/lib/dates";
import AdminLoanRow from "@/components/admin/AdminLoanRow";
import AdminToolRow from "@/components/admin/AdminToolRow";
import MemberRow from "@/components/admin/MemberRow";

// Mounted only for admins, so the admin queries never run for anyone else.
export default function AdminPanels() {
  const today = todayUtc();
  const loans = useQuery(api.admin.allLoans, { today });
  const tools = useQuery(api.tools.list, { today });
  const members = useQuery(api.admin.listUsers);

  return (
    <>
      <section className="flex flex-col gap-4">
        <h2 className="font-semibold text-stone-900">All loans</h2>
        {loans === undefined ? (
          <ul className="flex flex-col gap-4" aria-busy="true" aria-label="Loading loans">
            {[0, 1].map((i) => (
              <li key={i} className="h-24 animate-pulse rounded-lg bg-stone-200" />
            ))}
          </ul>
        ) : loans.length === 0 ? (
          <p className="text-stone-600">No loans yet.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {loans.map((loan) => (
              <AdminLoanRow key={loan._id} loan={loan} />
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-semibold text-stone-900">Listings</h2>
        {tools === undefined ? (
          <ul className="flex flex-col gap-4" aria-busy="true" aria-label="Loading listings">
            {[0, 1].map((i) => (
              <li key={i} className="h-16 animate-pulse rounded-lg bg-stone-200" />
            ))}
          </ul>
        ) : tools.length === 0 ? (
          <p className="text-stone-600">No tools listed yet.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {tools.map((tool) => (
              <AdminToolRow key={tool._id} tool={tool} />
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-semibold text-stone-900">Members</h2>
        {members === undefined ? (
          <ul className="flex flex-col gap-4" aria-busy="true" aria-label="Loading members">
            {[0, 1].map((i) => (
              <li key={i} className="h-16 animate-pulse rounded-lg bg-stone-200" />
            ))}
          </ul>
        ) : members.length === 0 ? (
          <p className="text-stone-600">No members yet.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {members.map((member) => (
              <MemberRow key={member._id} member={member} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
