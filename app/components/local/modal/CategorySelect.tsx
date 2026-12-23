import type { Category } from "@/app/lib/client/category-service";
import { BUDGET_LABELS, BUDGET_TYPES } from "@/app/lib/budget";

interface CategorySelectProps {
  label: string;
  value: string;
  categories: Category[];
  hasIncome?: boolean;
  onChange: (categoryId: string) => void;
}

export default function CategorySelect({ label, value, categories, hasIncome = false, onChange }: CategorySelectProps) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="field min-w-0 flex-1"
    >
      <option value="" disabled>Choose a category</option>
      {BUDGET_TYPES.filter((type) => hasIncome || type !== "INCOME").map((type) => (
        <optgroup key={type} label={BUDGET_LABELS[type]}>
          {categories.filter((category) => category.type === type).map(({ id, name }) => (
            <option key={id} value={id}>{name}</option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}
