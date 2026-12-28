"use client";

import Link from "next/link";
import { Show, SignInButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { CATEGORY_LABELS } from "@/lib/categories";

const focusRing =
  "rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2";

export default function Home() {
  const tools = useQuery(api.tools.publicList);

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900">LendLoop</h1>
        <p className="max-w-xl text-lg text-stone-600">Borrow what you need. Lend what you don&apos;t.</p>
        <Show
          when="signed-out"
          fallback={
            <Link
              href="/tools"
              className={`inline-flex w-fit bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 ${focusRing}`}
            >
              Browse tools
            </Link>
          }
        >
          <SignInButton>
            <button
              type="button"
              className={`w-fit bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 ${focusRing}`}
            >
              Sign in to lend or borrow
            </button>
          </SignInButton>
        </Show>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold text-stone-900">Available tools</h2>
        {tools === undefined ? (
          <ul className="grid gap-3 sm:grid-cols-2" aria-busy="true" aria-label="Loading tools">
            {[0, 1, 2, 3].map((i) => (
              <li key={i} className="h-16 animate-pulse rounded-lg bg-stone-200" />
            ))}
          </ul>
        ) : tools.length === 0 ? (
          <p className="text-stone-600">No tools listed yet.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {tools.map((tool) => (
              <li key={tool._id} className="rounded-lg border border-stone-200 bg-white p-4">
                <p className="font-medium text-stone-900">{tool.name}</p>
                <p className="text-sm text-stone-600">{CATEGORY_LABELS[tool.category]}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
