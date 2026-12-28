import type { Doc } from "@/convex/_generated/dataModel";
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/lib/categories";
import { inputClass } from "@/lib/ui";

type Category = Doc<"tools">["category"];
type Condition = Doc<"tools">["condition"];
export type Values = { name: string; category: Category; condition: Condition; description: string };

export const emptyValues: Values = { name: "", category: "power_tools", condition: "good", description: "" };

// The field set shared by the add and edit forms; limits mirror convex/tools.ts.
export default function ToolFields({ id, values, onChange }: { id: string; values: Values; onChange: (values: Values) => void }) {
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
