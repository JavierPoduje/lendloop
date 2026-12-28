"use client";

import { FormEvent, useId, useState } from "react";
import ToolFields, { type Values } from "@/components/my-listings/ToolFields";
import { errorMessage, primaryButton, secondaryButton } from "@/lib/ui";

export default function ToolForm({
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
      setError(errorMessage(err));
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
