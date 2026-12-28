import type { Doc } from "@/convex/_generated/dataModel";
import { CATEGORY_LABELS, CONDITION_LABELS } from "@/lib/categories";
import Field, { controlClass, selectClass, textareaClass } from "@/components/ui/Field";

type Category = Doc<"tools">["category"];
type Condition = Doc<"tools">["condition"];
export type Values = { name: string; category: Category; condition: Condition; description: string };

export const emptyValues: Values = { name: "", category: "power_tools", condition: "good", description: "" };

// The field set shared by the add and edit forms; limits mirror convex/tools.ts.
export default function ToolFields({ values, onChange }: { values: Values; onChange: (values: Values) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Name" className="sm:col-span-2">
        {(id) => <input id={id} required maxLength={80} value={values.name} onChange={(e) => onChange({ ...values, name: e.target.value })} className={controlClass} />}
      </Field>
      <Field label="Category">
        {(id) => (
          <select id={id} value={values.category} onChange={(e) => onChange({ ...values, category: e.target.value as Category })} className={selectClass}>
            {(Object.keys(CATEGORY_LABELS) as Category[]).map((key) => (
              <option key={key} value={key}>
                {CATEGORY_LABELS[key]}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Condition">
        {(id) => (
          <select id={id} value={values.condition} onChange={(e) => onChange({ ...values, condition: e.target.value as Condition })} className={selectClass}>
            {(Object.keys(CONDITION_LABELS) as Condition[]).map((key) => (
              <option key={key} value={key}>
                {CONDITION_LABELS[key]}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Description" aside={`${values.description.length}/500`} className="sm:col-span-2">
        {(id) => (
          <textarea id={id} rows={3} maxLength={500} value={values.description} onChange={(e) => onChange({ ...values, description: e.target.value })} className={textareaClass} />
        )}
      </Field>
    </div>
  );
}
