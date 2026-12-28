"use client";

import { useState } from "react";
import { ConvexError } from "convex/values";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { todayUtc } from "@/convex/lib/dates";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import LoanActivity from "@/components/LoanActivity";
import StatusBadge from "@/components/StatusBadge";

const focusRing =
  "rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2";
const primaryButton = `bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60 ${focusRing}`;
const secondaryButton = `border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-60 ${focusRing}`;

type Loan = FunctionReturnType<typeof api.admin.allLoans>[number];
type Tool = FunctionReturnType<typeof api.tools.list>[number];
type Member = FunctionReturnType<typeof api.admin.listUsers>[number];

function LoanRow({ loan }: { loan: Loan }) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold text-stone-900">{loan.toolName}</h3>
          <p className="text-sm text-stone-600">
            {loan.borrowerFirstName} from {loan.ownerFirstName} · {loan.startDate} to {loan.endDate}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={loan.status} />
          {loan.overdue && <StatusBadge status="overdue" />}
        </div>
      </div>
      <LoanActivity loanId={loan._id} />
    </li>
  );
}

function ToolRow({ tool }: { tool: Tool }) {
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const remove = useMutation(api.admin.removeTool);

  async function onRemove() {
    if (!window.confirm(`Remove ${tool.name}?`)) return;
    setRemoving(true);
    setError(null);
    try {
      await remove({ toolId: tool._id });
    } catch (err) {
      setError(err instanceof ConvexError ? String(err.data) : "Something went wrong");
      setRemoving(false);
    }
  }

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-stone-900">{tool.name}</h3>
          <p className="text-sm text-stone-600">Owner: {tool.ownerFirstName}</p>
        </div>
        <button type="button" onClick={onRemove} disabled={removing} className={`${secondaryButton} text-red-700 hover:text-red-900`}>
          Remove
        </button>
      </div>
      {error && (
        <p role="status" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </li>
  );
}

function MemberRow({ member }: { member: Member }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setTrustedLender = useMutation(api.admin.setTrustedLender);

  async function onToggle() {
    setPending(true);
    setError(null);
    try {
      await setTrustedLender({ userId: member._id, value: !member.trustedLender });
    } catch (err) {
      setError(err instanceof ConvexError ? String(err.data) : "Something went wrong");
    } finally {
      setPending(false);
    }
  }

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-stone-900">{member.name}</p>
        <button
          type="button"
          aria-pressed={member.trustedLender}
          onClick={onToggle}
          disabled={pending}
          className={member.trustedLender ? primaryButton : secondaryButton}
        >
          Trusted Lender
        </button>
      </div>
      {error && (
        <p role="status" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </li>
  );
}

// Mounted only for admins, so the admin queries never run for anyone else.
function AdminPanels() {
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
              <LoanRow key={loan._id} loan={loan} />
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
              <ToolRow key={tool._id} tool={tool} />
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
