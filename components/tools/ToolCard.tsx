import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/_generated/api";
import { todayUtc } from "@/convex/lib/dates";
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/lib/categories";
import RequestForm from "@/components/tools/RequestForm";

type Tool = FunctionReturnType<typeof api.tools.list>[number];

export default function ToolCard({ tool }: { tool: Tool }) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-white p-4">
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
  );
}
