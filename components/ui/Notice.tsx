import type { ReactNode } from "react";
import Icon from "@/components/ui/Icon";

// Inline feedback under the control that caused it. No toasts.
export default function Notice({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  return (
    <p role="status" className={`flex items-start gap-2 text-sm font-medium ${tone === "error" ? "text-brick-ink" : "text-moss-ink"}`}>
      <Icon name={tone === "error" ? "alert" : "check"} className="mt-0.5 size-4" />
      <span>{children}</span>
    </p>
  );
}
