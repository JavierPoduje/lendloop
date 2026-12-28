"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { emptyValues } from "@/components/my-listings/ToolFields";
import ToolForm from "@/components/my-listings/ToolForm";

// Without onClose (no listings yet) the form stays open and clears after each add.
export default function AddTool({ onClose }: { onClose?: () => void }) {
  const [formKey, setFormKey] = useState(0);
  const create = useMutation(api.tools.create);
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-5 shadow-lift">
      <h2 className="font-display text-heading text-ink">Add a tool</h2>
      <ToolForm
        key={formKey}
        initial={emptyValues}
        submitLabel="Add tool"
        onSave={(values) => create(values)}
        onDone={() => {
          setFormKey((key) => key + 1);
          onClose?.();
        }}
        onCancel={onClose}
      />
    </section>
  );
}
