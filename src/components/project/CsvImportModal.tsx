"use client";

import { useState } from "react";
import { X, Upload } from "lucide-react";
import toast from "react-hot-toast";
import type { Column } from "@/lib/db/schema";
import { parseCsvFile, mapCsvRowsToColumnKeys } from "@/lib/csv";
import { importTasksFromCsv } from "@/lib/actions";

export function CsvImportModal({
  projectId,
  columns,
  groups,
  onImported,
}: {
  projectId: string;
  columns: Column[];
  groups: string[];
  onImported: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState(groups[0] ?? "To-Do");
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);

  async function handleImport() {
    if (!file) return;
    setImporting(true);
    try {
      const rows = await parseCsvFile(file);
      const mapped = mapCsvRowsToColumnKeys(rows, columns);
      await importTasksFromCsv(projectId, group, mapped);
      toast.success(`Imported ${mapped.length} tasks`);
      setOpen(false);
      setFile(null);
      onImported();
    } catch {
      toast.error("Failed to import CSV");
    } finally {
      setImporting(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-sm text-neutral-600 transition hover:bg-neutral-50"
      >
        <Upload className="h-3.5 w-3.5" /> Import CSV
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-neutral-900">Import CSV</h2>
              <button onClick={() => setOpen(false)} className="text-neutral-400 hover:text-neutral-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mb-3 text-xs text-neutral-500">
              CSV headers should match your column names (e.g. Task, Owner, Status, Due Date).
            </p>
            <div className="flex flex-col gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-neutral-600">Import into group</label>
                <select
                  value={group}
                  onChange={(e) => setGroup(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-500"
                >
                  {groups.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="file"
                accept=".csv"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="text-sm"
              />
              <button
                onClick={handleImport}
                disabled={!file || importing}
                className="rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:opacity-50"
              >
                {importing ? "Importing..." : "Import"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
