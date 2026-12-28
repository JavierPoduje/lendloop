"use client";

import { FormEvent, useId, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { todayUtc } from "@/convex/lib/dates";
import { errorMessage, inputClass, primaryButton } from "@/lib/ui";

export default function RequestForm({ toolId }: { toolId: Id<"tools"> }) {
  const id = useId();
  const today = todayUtc();
  const request = useMutation(api.loans.request);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    try {
      await request({ toolId, startDate, endDate });
      setMessage({ ok: true, text: "Request sent" });
    } catch (error) {
      setMessage({ ok: false, text: errorMessage(error) });
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3 border-t border-stone-200 pt-3">
      <div className="grid grid-cols-2 gap-3">
        <label htmlFor={`${id}-from`} className="flex flex-col gap-1 text-sm text-stone-700">
          From
          <input
            id={`${id}-from`}
            type="date"
            required
            min={today}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className={inputClass}
          />
        </label>
        <label htmlFor={`${id}-to`} className="flex flex-col gap-1 text-sm text-stone-700">
          To
          <input
            id={`${id}-to`}
            type="date"
            required
            min={today}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className={inputClass}
          />
        </label>
      </div>
      <button type="submit" disabled={pending} className={primaryButton}>
        Request to borrow
      </button>
      {message && (
        <p role="status" className={`text-sm ${message.ok ? "text-emerald-700" : "text-red-700"}`}>
          {message.text}
        </p>
      )}
    </form>
  );
}
