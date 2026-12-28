"use client";

import { FormEvent, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import Button from "@/components/ui/Button";
import Field, { controlClass } from "@/components/ui/Field";
import Notice from "@/components/ui/Notice";
import { errorMessage } from "@/lib/ui";

// The card's footer: "Request to borrow" (the spec's words) opens the dates, so the grid stays calm until someone wants something.
export default function RequestForm({ toolId, owner, today }: { toolId: Id<"tools">; owner: string; today: string }) {
  const request = useMutation(api.loans.request);
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      await request({ toolId, startDate, endDate });
      setSent(true);
      setOpen(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  }

  function onCancel() {
    setOpen(false);
    setError(null);
  }

  if (!open) {
    return (
      <footer className="mt-auto border-t border-line pt-3">
        {sent ? (
          <Notice tone="success">Request sent. {owner} will hear about it.</Notice>
        ) : (
          <Button size="sm" block onClick={() => setOpen(true)}>
            Request to borrow
          </Button>
        )}
      </footer>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-auto flex flex-col gap-3 border-t border-line pt-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="From">
          {(id) => (
            <input id={id} type="date" required min={today} value={startDate} onChange={(e) => setStartDate(e.target.value)} className={controlClass} />
          )}
        </Field>
        <Field label="To">
          {(id) => (
            <input id={id} type="date" required min={startDate || today} value={endDate} onChange={(e) => setEndDate(e.target.value)} className={controlClass} />
          )}
        </Field>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="primary" disabled={pending}>
          Send request
        </Button>
        <Button variant="quiet" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
      </div>
      {error && <Notice tone="error">{error}</Notice>}
    </form>
  );
}
