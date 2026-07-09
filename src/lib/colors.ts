// Shared tag color palette for select / multi_select options (Tailwind bg+text pairs).
export const COLOR_CHOICES = [
  "bg-neutral-200 text-neutral-700",
  "bg-red-100 text-red-700",
  "bg-orange-100 text-orange-700",
  "bg-amber-100 text-amber-700",
  "bg-yellow-100 text-yellow-700",
  "bg-green-100 text-green-700",
  "bg-teal-100 text-teal-700",
  "bg-cyan-100 text-cyan-700",
  "bg-blue-100 text-blue-700",
  "bg-indigo-100 text-indigo-700",
  "bg-purple-100 text-purple-700",
  "bg-pink-100 text-pink-700",
  "bg-rose-100 text-rose-700",
];

// Bold "solid" counterpart for each light COLOR_CHOICES entry — used for Kanban column
// header bands, where a Monday-style solid color chip reads better than the light badge.
const ACCENT_FROM_LIGHT: Record<string, { bar: string; tint: string }> = {
  "bg-neutral-200 text-neutral-700": { bar: "bg-neutral-400", tint: "bg-neutral-50" },
  "bg-red-100 text-red-700": { bar: "bg-red-400", tint: "bg-red-50/60" },
  "bg-orange-100 text-orange-700": { bar: "bg-orange-400", tint: "bg-orange-50/60" },
  "bg-amber-100 text-amber-700": { bar: "bg-amber-400", tint: "bg-amber-50/60" },
  "bg-yellow-100 text-yellow-700": { bar: "bg-yellow-400", tint: "bg-yellow-50/60" },
  "bg-green-100 text-green-700": { bar: "bg-green-400", tint: "bg-green-50/60" },
  "bg-teal-100 text-teal-700": { bar: "bg-teal-400", tint: "bg-teal-50/60" },
  "bg-cyan-100 text-cyan-700": { bar: "bg-cyan-400", tint: "bg-cyan-50/60" },
  "bg-blue-100 text-blue-700": { bar: "bg-blue-400", tint: "bg-blue-50/60" },
  "bg-indigo-100 text-indigo-700": { bar: "bg-indigo-400", tint: "bg-indigo-50/60" },
  "bg-purple-100 text-purple-700": { bar: "bg-purple-400", tint: "bg-purple-50/60" },
  "bg-pink-100 text-pink-700": { bar: "bg-pink-400", tint: "bg-pink-50/60" },
  "bg-rose-100 text-rose-700": { bar: "bg-rose-400", tint: "bg-rose-50/60" },
};

const DEFAULT_ACCENT = { bar: "bg-neutral-300", tint: "bg-neutral-50" };

export function accentForColor(color: string | undefined): { bar: string; tint: string } {
  if (!color) return DEFAULT_ACCENT;
  return ACCENT_FROM_LIGHT[color] ?? DEFAULT_ACCENT;
}
