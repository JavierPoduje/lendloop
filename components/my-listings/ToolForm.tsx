"use client";

import { FormEvent, useState } from "react";
import ToolFields, { type Values } from "@/components/my-listings/ToolFields";
import Button from "@/components/ui/Button";
import Notice from "@/components/ui/Notice";
import { errorMessage } from "@/lib/ui";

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
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <ToolFields values={values} onChange={setValues} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" disabled={pending}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button variant="quiet" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
        )}
      </div>
      {error && <Notice tone="error">{error}</Notice>}
    </form>
  );
}
