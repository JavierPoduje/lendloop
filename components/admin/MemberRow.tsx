"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { errorMessage, primaryButton, secondaryButton } from "@/lib/ui";

type Member = FunctionReturnType<typeof api.admin.listUsers>[number];

export default function MemberRow({ member }: { member: Member }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setTrustedLender = useMutation(api.admin.setTrustedLender);

  async function onToggle() {
    setPending(true);
    setError(null);
    try {
      await setTrustedLender({ userId: member._id, value: !member.trustedLender });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <li className="flex flex-col gap-2 rounded-lg border border-stone-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-stone-900">{member.name}</p>
        <button
          type="button"
          aria-pressed={member.trustedLender}
          onClick={onToggle}
          disabled={pending}
          className={member.trustedLender ? primaryButton : secondaryButton}
        >
          Trusted Lender
        </button>
      </div>
      {error && (
        <p role="status" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </li>
  );
}
