"use client";

import { useState } from "react";
import { useMutation } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import Avatar from "@/components/ui/Avatar";
import Notice from "@/components/ui/Notice";
import { errorMessage } from "@/lib/ui";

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
    <li className="flex flex-col gap-2 px-5 py-3">
      <div className="flex items-center gap-4">
        <Avatar name={member.name} seed={member.name.split(" ")[0]} />
        <p className="min-w-0 flex-1 text-item text-ink">{member.name}</p>
        {/* A switch drawn over a pressed-state button: the label stays "Trusted Lender", aria-pressed says on or off. */}
        <button
          type="button"
          aria-pressed={member.trustedLender}
          onClick={onToggle}
          disabled={pending}
          className="group inline-flex items-center gap-3 rounded-pill py-1 pr-1 pl-3 text-sm font-semibold text-ink enabled:hover:bg-surface-sunken disabled:opacity-55"
        >
          Trusted Lender
          <span
            aria-hidden="true"
            className="relative h-6 w-10 rounded-pill border-[1.5px] border-line-control bg-surface transition-colors group-aria-pressed:border-moss group-aria-pressed:bg-moss motion-reduce:transition-none"
          >
            <span className="absolute top-[3px] left-[3px] size-[15px] rounded-pill bg-line-control transition-transform group-aria-pressed:translate-x-4 group-aria-pressed:bg-on-moss motion-reduce:transition-none" />
          </span>
        </button>
      </div>
      {error && (
        <div className="pl-12">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
    </li>
  );
}
