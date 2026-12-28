"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { CATEGORY_LABELS } from "@/lib/categories";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Notice from "@/components/ui/Notice";
import { errorMessage } from "@/lib/ui";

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
    <li className="flex flex-col gap-2 px-5 py-3">
      <div className="flex items-center gap-4">
        <Avatar name={tool.ownerFirstName} seed={tool.ownerFirstName} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="text-item text-ink">{tool.name}</h3>
          <p className="text-meta text-ink-muted">
            Lent by {tool.ownerFirstName} · {CATEGORY_LABELS[tool.category]}
          </p>
        </div>
        <Button variant="danger" size="sm" onClick={onRemove} disabled={removing}>
          Remove
        </Button>
      </div>
      {error && (
        <div className="pl-12">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
    </li>
  );
}
