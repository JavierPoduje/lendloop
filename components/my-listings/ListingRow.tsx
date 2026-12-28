"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/lib/categories";
import ToolForm from "@/components/my-listings/ToolForm";
import Button from "@/components/ui/Button";
import Notice from "@/components/ui/Notice";
import { errorMessage } from "@/lib/ui";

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

  if (editing) {
    return (
      <li className="p-5">
        <ToolForm
          initial={{ name: tool.name, category: tool.category, condition: tool.condition, description: tool.description }}
          submitLabel="Save changes"
          onSave={(values) => update({ toolId: tool._id, ...values })}
          onDone={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-item text-ink">{tool.name}</h3>
          <p className="text-meta text-ink-muted">
            {CATEGORY_LABELS[tool.category]} · {CONDITION_LABELS[tool.condition]}
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => setEditing(true)} disabled={deleting}>
            Edit
          </Button>
          <Button variant="danger" size="sm" onClick={onDelete} disabled={deleting}>
            Delete
          </Button>
        </div>
      </div>
      {tool.description && <p className="text-ink-muted">{tool.description}</p>}
      {error && <Notice tone="error">{error}</Notice>}
    </li>
  );
}
