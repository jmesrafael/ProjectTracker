import type { SelectOption } from "@/lib/db/schema";

export function ColumnBadge({ option }: { option: SelectOption | undefined }) {
  if (!option) {
    return <span className="text-xs text-neutral-400">—</span>;
  }
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${option.color}`}>
      {option.label}
    </span>
  );
}
