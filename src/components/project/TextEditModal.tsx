"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { THEMES, type ThemeTokens } from "@/lib/theme";

export function TextEditModal({
  label,
  value,
  theme = THEMES.neutral,
  onSave,
  onClose,
}: {
  label: string;
  value: string;
  theme?: ThemeTokens;
  onSave: (value: string) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(value);

  function handleSave() {
    onSave(draft);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className={`w-full max-w-lg rounded-2xl ${theme.surfaceBg} shadow-xl`}>
        <div className={`flex items-center justify-between border-b ${theme.surfaceBorder} px-5 py-4`}>
          <h2 className={`text-base font-semibold ${theme.textPrimary}`}>{label}</h2>
          <button onClick={onClose} className={`${theme.textMuted} hover:opacity-70`}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 py-4">
          <textarea
            autoFocus
            rows={10}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
            }}
            className={`w-full resize-y rounded-lg border ${theme.surfaceBorder} bg-transparent px-3 py-2 text-sm ${theme.textPrimary} outline-none focus:ring-2 focus:ring-neutral-200`}
          />
        </div>

        <div className={`flex justify-end gap-2 border-t ${theme.surfaceBorder} px-5 py-4`}>
          <button
            onClick={onClose}
            className={`rounded-lg border ${theme.surfaceBorder} px-4 py-2 text-sm font-medium ${theme.textMuted} hover:opacity-80`}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${theme.accentBg} ${theme.accentBgHover} ${theme.accentText}`}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
