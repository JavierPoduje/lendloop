"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/lib/categories";
import ToolForm from "@/components/my-listings/ToolForm";
import { errorMessage, secondaryButton } from "@/lib/ui";

type Tool = FunctionReturnType<typeof api.tools.mine>[number];

export default function ListingRow({ tool }: { tool: Tool }) {
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const update = useMutation(api.tools.update);
  const remove = useMutation(api.tools.remove);

  async function onDelete() {
    if (!window.confirm(`Delete ${tool.name}?`)) return;
    setDeleting(true);
    setError(null);
    try {
      await remove({ toolId: tool._id });
    } catch (err) {
      setError(errorMessage(err));
      setDeleting(false);
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-white p-4">
      {editing ? (
        <ToolForm
          initial={{ name: tool.name, category: tool.category, condition: tool.condition, description: tool.description }}
          submitLabel="Save changes"
          onSave={(values) => update({ toolId: tool._id, ...values })}
          onDone={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <>
          <div>
            <h3 className="font-semibold text-stone-900">{tool.name}</h3>
            <p className="text-sm text-stone-600">
              {CATEGORY_LABELS[tool.category]} · {CONDITION_LABELS[tool.condition]}
            </p>
          </div>
          <p className="text-sm text-stone-700">{tool.description}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setEditing(true)} disabled={deleting} className={secondaryButton}>
              Edit
            </button>
            <button type="button" onClick={onDelete} disabled={deleting} className={`${secondaryButton} text-red-700 hover:text-red-900`}>
              Delete
            </button>
          </div>
          {error && (
            <p role="status" className="text-sm text-red-700">
              {error}
            </p>
          )}
        </>
      )}
    </li>
  );
}
