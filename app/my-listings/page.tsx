"use client";

import { FormEvent, useId, useState } from "react";
import { ConvexError } from "convex/values";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import { useIsUserStored } from "@/components/ConvexClientProvider";
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/lib/categories";

const focusRing =
  "rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2";
const inputClass = `border border-stone-300 bg-white px-2 py-1.5 text-stone-900 ${focusRing}`;
const primaryButton = `bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60 ${focusRing}`;
const secondaryButton = `border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-60 ${focusRing}`;

type Category = Doc<"tools">["category"];
type Condition = Doc<"tools">["condition"];
type Values = { name: string; category: Category; condition: Condition; description: string };
type Tool = FunctionReturnType<typeof api.tools.mine>[number];

const emptyValues: Values = { name: "", category: "power_tools", condition: "good", description: "" };

// The field set shared by the add and edit forms; limits mirror convex/tools.ts.
function ToolFields({ id, values, onChange }: { id: string; values: Values; onChange: (values: Values) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label htmlFor={`${id}-name`} className="flex flex-col gap-1 text-sm text-stone-700 sm:col-span-2">
        Name
        <input
          id={`${id}-name`}
          required
          maxLength={80}
          value={values.name}
          onChange={(e) => onChange({ ...values, name: e.target.value })}
          className={inputClass}
        />
      </label>
      <label htmlFor={`${id}-category`} className="flex flex-col gap-1 text-sm text-stone-700">
        Category
        <select
          id={`${id}-category`}
          value={values.category}
          onChange={(e) => onChange({ ...values, category: e.target.value as Category })}
          className={inputClass}
        >
          {(Object.keys(CATEGORY_LABELS) as Category[]).map((key) => (
            <option key={key} value={key}>
              {CATEGORY_LABELS[key]}
            </option>
          ))}
        </select>
      </label>
      <label htmlFor={`${id}-condition`} className="flex flex-col gap-1 text-sm text-stone-700">
        Condition
        <select
          id={`${id}-condition`}
          value={values.condition}
          onChange={(e) => onChange({ ...values, condition: e.target.value as Condition })}
          className={inputClass}
        >
          {(Object.keys(CONDITION_LABELS) as Condition[]).map((key) => (
            <option key={key} value={key}>
              {CONDITION_LABELS[key]}
            </option>
          ))}
        </select>
      </label>
      <div className="flex flex-col gap-1 text-sm text-stone-700 sm:col-span-2">
        <div className="flex items-baseline justify-between">
          <label htmlFor={`${id}-description`}>Description</label>
          <span className="text-xs text-stone-500">{values.description.length}/500</span>
        </div>
        <textarea
          id={`${id}-description`}
          rows={3}
          maxLength={500}
          value={values.description}
          onChange={(e) => onChange({ ...values, description: e.target.value })}
          className={inputClass}
        />
      </div>
    </div>
  );
}

function ToolForm({
  initial,
  submitLabel,
  onSave,
  onDone,
  onCancel,
}: {
  initial: Values;
  submitLabel: string;
  onSave: (values: Values) => Promise<unknown>;
  onDone: () => void;
  onCancel?: () => void;
}) {
  const id = useId();
  const [values, setValues] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await onSave(values);
      onDone();
    } catch (err) {
      setError(err instanceof ConvexError ? String(err.data) : "Something went wrong");
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <ToolFields id={id} values={values} onChange={setValues} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={primaryButton}>
          {submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={pending} className={secondaryButton}>
            Cancel
          </button>
        )}
      </div>
      {error && (
        <p role="status" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}

function AddTool() {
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

function ToolRow({ tool }: { tool: Tool }) {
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
      setError(err instanceof ConvexError ? String(err.data) : "Something went wrong");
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

export default function MyListingsPage() {
  const stored = useIsUserStored();
  const tools = useQuery(api.tools.mine, stored ? {} : "skip");

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold text-stone-900">My listings</h1>
      <AddTool />

      <section className="flex flex-col gap-4">
        <h2 className="font-semibold text-stone-900">Your tools</h2>
        {tools === undefined ? (
          <ul className="flex flex-col gap-4" aria-busy="true" aria-label="Loading tools">
            {[0, 1].map((i) => (
              <li key={i} className="h-32 animate-pulse rounded-lg bg-stone-200" />
            ))}
          </ul>
        ) : tools.length === 0 ? (
          <p className="text-stone-600">You have not listed any tools yet.</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {tools.map((tool) => (
              <ToolRow key={tool._id} tool={tool} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
