import { useId, type ReactNode } from "react";

// Inputs, selects and textareas share this look; selects add `appearance-none` and the chevron below.
export const inputClass =
  "w-full rounded-sm border border-line-control bg-surface px-3 font-text text-control text-ink focus-visible:border-moss focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus";
export const controlClass = `h-control ${inputClass}`;
export const selectClass = `${controlClass} appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='16'%20height='16'%20fill='none'%20stroke='%236a5d4d'%20stroke-width='1.75'%20stroke-linecap='round'%20stroke-linejoin='round'%3E%3Cpath%20d='m4%206%204%204%204-4'/%3E%3C/svg%3E")] bg-[position:right_12px_center] bg-no-repeat pr-9`;
export const textareaClass = `${inputClass} min-h-22 py-2.5 leading-[22px]`;

// A label above its control. The control receives the id, so the label is always tied to it.
export default function Field({
  label,
  aside,
  className,
  children,
}: {
  label: string;
  aside?: ReactNode;
  className?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className={`flex min-w-0 flex-col gap-1.5 ${className ?? ""}`}>
      <div className="flex justify-between gap-2 text-meta">
        <label htmlFor={id} className="font-semibold text-ink">
          {label}
        </label>
        {aside && <span className="text-ink-muted">{aside}</span>}
      </div>
      {children(id)}
    </div>
  );
}
