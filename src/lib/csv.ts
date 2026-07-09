import Papa from "papaparse";
import type { Column, Task } from "@/lib/db/schema";

export function parseCsvFile(file: File): Promise<Record<string, string>[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => resolve(results.data),
      error: (err) => reject(err),
    });
  });
}

export function mapCsvRowsToColumnKeys(
  rows: Record<string, string>[],
  columns: Column[]
): Record<string, string | string[]>[] {
  const labelToColumn = new Map(columns.map((c) => [c.label.trim().toLowerCase(), c]));
  return rows.map((row) => {
    const mapped: Record<string, string | string[]> = {};
    for (const [header, value] of Object.entries(row)) {
      const col = labelToColumn.get(header.trim().toLowerCase());
      if (!col) continue;
      if (col.type === "multi_select") {
        const tokens = value ? value.split(/[;,]/).map((v) => v.trim()).filter(Boolean) : [];
        mapped[col.key] = tokens.map((token) => {
          const match = (col.options ?? []).find(
            (o) => o.label.toLowerCase() === token.toLowerCase() || o.value.toLowerCase() === token.toLowerCase()
          );
          return match ? match.value : token;
        });
      } else {
        mapped[col.key] = value;
      }
    }
    return mapped;
  });
}

export function exportTasksToCsv(columns: Column[], tasks: Task[], projectName: string) {
  const visibleColumns = [...columns].filter((c) => c.visible).sort((a, b) => a.order - b.order);
  const rows = tasks.map((task) => {
    const row: Record<string, string> = { Group: task.groupName };
    for (const col of visibleColumns) {
      const value = task.values?.[col.key];
      if (value === null || value === undefined) {
        row[col.label] = "";
      } else if (Array.isArray(value)) {
        row[col.label] = value.join("; ");
      } else {
        row[col.label] = String(value);
      }
    }
    return row;
  });
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${projectName.replace(/[^a-z0-9]+/gi, "_")}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}
