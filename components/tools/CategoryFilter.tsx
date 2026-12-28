"use client";

import { useId } from "react";
import { CATEGORY_LABELS } from "@/lib/categories";
import { inputClass } from "@/lib/ui";

export type Category = keyof typeof CATEGORY_LABELS;

export default function CategoryFilter({
  value,
  onChange,
}: {
  value: Category | undefined;
  onChange: (value: Category | undefined) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1 text-sm text-stone-700">
      <label htmlFor={id}>Category</label>
      <select
        id={id}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value ? (e.target.value as Category) : undefined)}
        className={inputClass}
      >
        <option value="">All categories</option>
        {(Object.keys(CATEGORY_LABELS) as Category[]).map((key) => (
          <option key={key} value={key}>
            {CATEGORY_LABELS[key]}
          </option>
        ))}
      </select>
    </div>
  );
}
