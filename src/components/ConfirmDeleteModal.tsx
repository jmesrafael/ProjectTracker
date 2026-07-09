"use client";

import { useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { THEMES, type ThemeTokens } from "@/lib/theme";

export function ConfirmDeleteModal({
  title,
  description,
  confirmText,
  onConfirm,
  onClose,
  theme = THEMES.neutral,
}: {
  title: string;
  description: string;
  confirmText: string;
  onConfirm: () => void;
  onClose: () => void;
  theme?: ThemeTokens;
}) {
  const [typed, setTyped] = useState("");
  const matches = typed === confirmText;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className={`w-full max-w-md rounded-2xl ${theme.surfaceBg} shadow-xl`}>
        <div className={`flex items-center justify-between border-b ${theme.surfaceBorder} px-5 py-4`}>
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            <h2 className={`text-base font-semibold ${theme.textPrimary}`}>{title}</h2>
          </div>
          <button onClick={onClose} className={`${theme.textMuted} hover:opacity-70`}>
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 py-4">
          <p className={`mb-4 text-sm ${theme.textMuted}`}>{description}</p>
          <label className={`mb-1 block text-xs font-medium ${theme.textMuted}`}>
            Type <span className={`font-semibold ${theme.textPrimary}`}>{confirmText}</span> to confirm
          </label>
          <input
            autoFocus
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches) onConfirm();
              if (e.key === "Escape") onClose();
            }}
            placeholder={confirmText}
            className={`w-full rounded-lg border ${theme.surfaceBorder} bg-transparent px-3 py-2 text-sm ${theme.textPrimary} outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100`}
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
            onClick={onConfirm}
            disabled={!matches}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
