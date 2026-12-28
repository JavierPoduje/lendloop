"use client";

import { FormEvent, useId, useState } from "react";
import { ConvexError } from "convex/values";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { todayUtc } from "@/convex/lib/dates";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/lib/categories";

const focusRing =
  "rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2";

type Category = keyof typeof CATEGORY_LABELS;

function RequestForm({ toolId }: { toolId: Id<"tools"> }) {
  const id = useId();
  const today = todayUtc();
  const request = useMutation(api.loans.request);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      await request({ toolId, startDate, endDate });
      setMessage({ ok: true, text: "Request sent" });
    } catch (error) {
      setMessage({ ok: false, text: error instanceof ConvexError ? String(error.data) : "Something went wrong" });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 border-t border-stone-200 pt-3">
      <div className="grid grid-cols-2 gap-3">
        <label htmlFor={`${id}-from`} className="flex flex-col gap-1 text-sm text-stone-700">
          From
          <input
            id={`${id}-from`}
            type="date"
            required
            min={today}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className={`border border-stone-300 bg-white px-2 py-1.5 text-stone-900 ${focusRing}`}
          />
        </label>
        <label htmlFor={`${id}-to`} className="flex flex-col gap-1 text-sm text-stone-700">
          To
          <input
            id={`${id}-to`}
            type="date"
            required
            min={today}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className={`border border-stone-300 bg-white px-2 py-1.5 text-stone-900 ${focusRing}`}
          />
        </label>
      </div>
      <button
        type="submit"
        disabled={pending}
        className={`bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60 ${focusRing}`}
      >
        Request to borrow
      </button>
      {message && (
        <p role="status" className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-700"}`}>
          {message.text}
        </p>
      )}
    </form>
  );
}

export default function ToolsPage() {
  const stored = useIsUserStored();
  const filterId = useId();
  const [category, setCategory] = useState<Category | undefined>(undefined);
  const tools = useQuery(api.tools.list, stored ? { category, today: todayUtc() } : "skip");

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-semibold text-stone-900">Tools</h1>
        <div className="flex flex-col gap-1 text-sm text-stone-700">
          <label htmlFor={filterId}>Category</label>
          <select
            id={filterId}
            value={category ?? ""}
            onChange={(e) => setCategory(e.target.value ? (e.target.value as Category) : undefined)}
            className={`border border-stone-300 bg-white px-2 py-1.5 text-stone-900 ${focusRing}`}
          >
            <option value="">All categories</option>
            {(Object.keys(CATEGORY_LABELS) as Category[]).map((key) => (
              <option key={key} value={key}>
                {CATEGORY_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
      </header>

      {tools === undefined ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading tools">
          {[0, 1, 2].map((i) => (
            <li key={i} className="h-48 animate-pulse rounded-lg bg-stone-200" />
          ))}
        </ul>
      ) : tools.length === 0 ? (
        <p className="text-stone-600">No tools listed yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tools.map((tool) => (
            <li key={tool._id} className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-white p-4">
              <div>
                <h2 className="font-semibold text-stone-900">{tool.name}</h2>
                <p className="text-sm text-stone-600">
                  {CATEGORY_LABELS[tool.category]} · {CONDITION_LABELS[tool.condition]}
                </p>
              </div>
              <p className="text-sm text-stone-700">{tool.description}</p>
              <p className="flex flex-wrap items-center gap-2 text-sm text-stone-600">
                Lent by {tool.ownerFirstName}
                {tool.ownerTrusted && (
                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-900 ring-1 ring-inset ring-emerald-300">
                    Trusted Lender
                  </span>
                )}
              </p>
              {tool.onLoanUntil ? (
                <span className="w-fit rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900 ring-1 ring-inset ring-amber-300">
                  {tool.onLoanUntil < todayUtc() ? `On loan, overdue since ${tool.onLoanUntil}` : `On loan until ${tool.onLoanUntil}`}
                </span>
              ) : (
                <span className="w-fit rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-900 ring-1 ring-inset ring-emerald-300">
                  Available
                </span>
              )}
              {tool.isMine ? (
                <p className="mt-auto border-t border-stone-200 pt-3 text-sm text-stone-600">Your tool</p>
              ) : (
                <RequestForm toolId={tool._id} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
