"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { emptyValues } from "@/components/my-listings/ToolFields";
import ToolForm from "@/components/my-listings/ToolForm";

export default function AddTool() {
  const [formKey, setFormKey] = useState(0);
  const create = useMutation(api.tools.create);
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-stone-200 bg-white p-4">
      <h2 className="font-semibold text-stone-900">Add a tool</h2>
      <ToolForm
        key={formKey}
        initial={emptyValues}
        submitLabel="Add tool"
        onSave={(values) => create(values)}
        onDone={() => setFormKey((key) => key + 1)}
      />
    </section>
  );
}
