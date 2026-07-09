// Shared tag color palette for select / multi_select options.
// Bold, solid, Monday-style chips (not pale) — vibrant background with readable text.
export const COLOR_CHOICES = [
  "bg-neutral-500 text-white",
  "bg-red-600 text-white",
  "bg-orange-500 text-white",
  "bg-amber-400 text-amber-950",
  "bg-yellow-400 text-yellow-950",
  "bg-green-600 text-white",
  "bg-teal-600 text-white",
  "bg-cyan-600 text-white",
  "bg-blue-600 text-white",
  "bg-indigo-600 text-white",
  "bg-purple-600 text-white",
  "bg-pink-600 text-white",
  "bg-rose-600 text-white",
];

// Column accent (header band + faint column tint) for the Kanban board, keyed on the
// bold option color above.
const ACCENT_FROM_COLOR: Record<string, { bar: string; tint: string }> = {
  "bg-neutral-500 text-white": { bar: "bg-neutral-500", tint: "bg-neutral-50" },
  "bg-red-600 text-white": { bar: "bg-red-600", tint: "bg-red-50/60" },
  "bg-orange-500 text-white": { bar: "bg-orange-500", tint: "bg-orange-50/60" },
  "bg-amber-400 text-amber-950": { bar: "bg-amber-400", tint: "bg-amber-50/60" },
  "bg-yellow-400 text-yellow-950": { bar: "bg-yellow-400", tint: "bg-yellow-50/60" },
  "bg-green-600 text-white": { bar: "bg-green-600", tint: "bg-green-50/60" },
  "bg-teal-600 text-white": { bar: "bg-teal-600", tint: "bg-teal-50/60" },
  "bg-cyan-600 text-white": { bar: "bg-cyan-600", tint: "bg-cyan-50/60" },
  "bg-blue-600 text-white": { bar: "bg-blue-600", tint: "bg-blue-50/60" },
  "bg-indigo-600 text-white": { bar: "bg-indigo-600", tint: "bg-indigo-50/60" },
  "bg-purple-600 text-white": { bar: "bg-purple-600", tint: "bg-purple-50/60" },
  "bg-pink-600 text-white": { bar: "bg-pink-600", tint: "bg-pink-50/60" },
  "bg-rose-600 text-white": { bar: "bg-rose-600", tint: "bg-rose-50/60" },
};

const DEFAULT_ACCENT = { bar: "bg-neutral-400", tint: "bg-neutral-50" };

export function accentForColor(color: string | undefined): { bar: string; tint: string } {
  if (!color) return DEFAULT_ACCENT;
  return ACCENT_FROM_COLOR[color] ?? DEFAULT_ACCENT;
}
