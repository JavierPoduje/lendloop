import { CATEGORY_LABELS } from "@/lib/categories";
import Field, { selectClass } from "@/components/ui/Field";

export type Category = keyof typeof CATEGORY_LABELS;

export default function CategoryFilter({
  value,
  onChange,
}: {
  value: Category | undefined;
  onChange: (value: Category | undefined) => void;
}) {
  return (
    <Field label="Category" className="w-full sm:w-56">
      {(id) => (
        <select
          id={id}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value ? (e.target.value as Category) : undefined)}
          className={selectClass}
        >
          <option value="">All categories</option>
          {(Object.keys(CATEGORY_LABELS) as Category[]).map((key) => (
            <option key={key} value={key}>
              {CATEGORY_LABELS[key]}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
