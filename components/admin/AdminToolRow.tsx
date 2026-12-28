"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { errorMessage, secondaryButton } from "@/lib/ui";

type Tool = FunctionReturnType<typeof api.tools.list>[number];

export default function AdminToolRow({ tool }: { tool: Tool }) {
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
      setError(errorMessage(err));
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
