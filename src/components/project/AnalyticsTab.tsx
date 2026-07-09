"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { Column, Task } from "@/lib/db/schema";
import { ColumnBadge } from "./ColumnBadge";
import { computeHealth, isDoneStatus } from "@/lib/derived";
import { STATUS_KEY, DUE_DATE_KEY } from "@/lib/template";
import { taskCompletionPercent } from "@/lib/task-metrics";
import { THEMES, type ThemeTokens } from "@/lib/theme";

const CATEGORICAL = ["#2a78d6", "#1baf7a", "#eda100", "#008300", "#4a3aa7", "#e34948", "#e87ba4", "#eb6834"];

const STATUS_COLORS: Record<string, string> = {
  not_started: "#898781",
  working_on_it: "#fab219",
  done: "#0ca30c",
  blocked: "#d03b3b",
  on_hold: "#ec835a",
};

const CHROME = {
  grid: "#e1e0d9",
  axis: "#898781",
  surface: "#fcfcfb",
};

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number; name: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs shadow-md">
      <div className="mb-0.5 font-medium text-neutral-800">{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="text-neutral-500">
          {p.name}: <span className="font-medium text-neutral-800">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

function ownersOfTask(task: Task, ownerColumn: Column): string[] {
  const v = task.values?.[ownerColumn.key];
  if (Array.isArray(v)) return v;
  if (typeof v === "string" && v) return [v];
  return [];
}

export function AnalyticsTab({
  columns,
  tasks,
  theme = THEMES.neutral,
}: {
  columns: Column[];
  tasks: Task[];
  theme?: ThemeTokens;
}) {
  const ownerColumn =
    columns.find((c) => c.key === "assignee" || c.key === "owner") ??
    columns.find((c) => c.type === "multi_select") ??
    columns.find((c) => c.type === "select" && c.key !== STATUS_KEY);
  const statusColumn = columns.find((c) => c.key === STATUS_KEY);

  const total = tasks.length;
  const done = tasks.filter((t) => isDoneStatus(t.values?.[STATUS_KEY])).length;
  const blocked = tasks.filter((t) => t.values?.[STATUS_KEY] === "blocked").length;
  const overdue = tasks.filter((t) => computeHealth(t.values?.[STATUS_KEY], t.values?.[DUE_DATE_KEY]) === "Overdue").length;
  const inProgress = total - done - blocked;

  const summary = [
    { label: "Total Tasks", value: total },
    { label: "Done", value: done },
    { label: "In Progress", value: inProgress },
    { label: "Blocked", value: blocked },
    { label: "Overdue", value: overdue },
  ];

  const statusData = statusColumn
    ? (statusColumn.options ?? []).map((opt) => ({
        name: opt.label,
        value: tasks.filter((t) => t.values?.[STATUS_KEY] === opt.value).length,
        color: STATUS_COLORS[opt.value] ?? "#898781",
      }))
    : [];

  let ownerCompletionData: { name: string; value: number }[] = [];
  let ownerOverdueData: { name: string; value: number }[] = [];
  let teamRows: {
    value: string;
    label: string;
    total: number;
    done: number;
    inProgress: number;
    blocked: number;
    overdue: number;
    completion: number;
  }[] = [];

  if (ownerColumn) {
    const owners = ownerColumn.options ?? [];
    const ownerValues = Array.from(
      new Set([...owners.map((o) => o.value), ...tasks.flatMap((t) => ownersOfTask(t, ownerColumn))])
    );

    teamRows = ownerValues.map((val) => {
      const label = owners.find((o) => o.value === val)?.label ?? String(val);
      const ownerTasks = tasks.filter((t) => ownersOfTask(t, ownerColumn).includes(val));
      const oDone = ownerTasks.filter((t) => isDoneStatus(t.values?.[STATUS_KEY])).length;
      const oBlocked = ownerTasks.filter((t) => t.values?.[STATUS_KEY] === "blocked").length;
      const oOverdue = ownerTasks.filter(
        (t) => computeHealth(t.values?.[STATUS_KEY], t.values?.[DUE_DATE_KEY]) === "Overdue"
      ).length;
      const completion = ownerTasks.length
        ? Math.round(ownerTasks.reduce((s, t) => s + taskCompletionPercent(t), 0) / ownerTasks.length)
        : 0;
      return {
        value: val,
        label,
        total: ownerTasks.length,
        done: oDone,
        inProgress: ownerTasks.length - oDone - oBlocked,
        blocked: oBlocked,
        overdue: oOverdue,
        completion,
      };
    });

    ownerCompletionData = teamRows.map((r) => ({ name: r.label, value: r.completion }));
    ownerOverdueData = teamRows.map((r) => ({ name: r.label, value: r.overdue }));
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {summary.map((s) => (
          <div key={s.label} className={`rounded-2xl border p-4 shadow-sm ${theme.surfaceBorder} ${theme.surfaceBg}`}>
            <div className={`mb-1 text-xs font-medium uppercase tracking-wide ${theme.textMuted}`}>{s.label}</div>
            <div className={`text-2xl font-semibold ${theme.textPrimary}`}>{s.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {statusColumn && (
          <div className={`rounded-2xl border p-4 shadow-sm ${theme.surfaceBorder} ${theme.surfaceBg}`}>
            <h3 className={`mb-3 text-sm font-medium ${theme.textPrimary}`}>Task Count by Status</h3>
            {total === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={statusData} margin={{ left: -20 }}>
                  <CartesianGrid vertical={false} stroke={CHROME.grid} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: CHROME.axis }} axisLine={{ stroke: CHROME.grid }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: CHROME.axis }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
                  <Bar dataKey="value" name="Tasks" radius={[4, 4, 0, 0]} maxBarSize={48}>
                    {statusData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        )}

        {ownerColumn && (
          <div className={`rounded-2xl border p-4 shadow-sm ${theme.surfaceBorder} ${theme.surfaceBg}`}>
            <h3 className={`mb-3 text-sm font-medium ${theme.textPrimary}`}>Completion % by Assignee</h3>
            {ownerCompletionData.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={ownerCompletionData} margin={{ left: -20 }}>
                  <CartesianGrid vertical={false} stroke={CHROME.grid} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: CHROME.axis }} axisLine={{ stroke: CHROME.grid }} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: CHROME.axis }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
                  <Bar dataKey="value" name="Completion %" radius={[4, 4, 0, 0]} maxBarSize={48}>
                    {ownerCompletionData.map((_, i) => (
                      <Cell key={i} fill={CATEGORICAL[i % CATEGORICAL.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        )}

        {ownerColumn && (
          <div className={`rounded-2xl border p-4 shadow-sm lg:col-span-2 ${theme.surfaceBorder} ${theme.surfaceBg}`}>
            <h3 className={`mb-3 text-sm font-medium ${theme.textPrimary}`}>Overdue Tasks by Assignee</h3>
            {ownerOverdueData.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={ownerOverdueData} margin={{ left: -20 }}>
                  <CartesianGrid vertical={false} stroke={CHROME.grid} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: CHROME.axis }} axisLine={{ stroke: CHROME.grid }} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: CHROME.axis }} axisLine={false} tickLine={false} />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(0,0,0,0.03)" }} />
                  <Bar dataKey="value" name="Overdue" fill="#d03b3b" radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        )}
      </div>

      {ownerColumn && (
        <div className={`rounded-2xl border shadow-sm ${theme.surfaceBorder} ${theme.surfaceBg}`}>
          <h3 className={`border-b px-4 py-3 text-sm font-medium ${theme.surfaceBorder} ${theme.textPrimary}`}>Team</h3>
          {teamRows.length === 0 ? (
            <EmptyChart />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-neutral-100 text-xs font-medium uppercase tracking-wide text-neutral-400">
                    <th className="px-4 py-2 text-left">Person</th>
                    <th className="px-4 py-2 text-right">Total</th>
                    <th className="px-4 py-2 text-right">Done</th>
                    <th className="px-4 py-2 text-right">In Progress</th>
                    <th className="px-4 py-2 text-right">Blocked</th>
                    <th className="px-4 py-2 text-right">Overdue</th>
                    <th className="px-4 py-2 text-right">Completion</th>
                  </tr>
                </thead>
                <tbody>
                  {teamRows.map((row) => {
                    const opt = (ownerColumn.options ?? []).find((o) => o.value === row.value);
                    return (
                      <tr key={row.value} className="border-b border-neutral-50 last:border-b-0">
                        <td className="px-4 py-2">
                          <ColumnBadge option={opt ?? { value: row.value, label: row.label, color: "bg-neutral-200 text-neutral-700" }} />
                        </td>
                        <td className="px-4 py-2 text-right text-neutral-700">{row.total}</td>
                        <td className="px-4 py-2 text-right text-green-700">{row.done}</td>
                        <td className="px-4 py-2 text-right text-amber-700">{row.inProgress}</td>
                        <td className="px-4 py-2 text-right text-red-700">{row.blocked}</td>
                        <td className="px-4 py-2 text-right text-red-700">{row.overdue}</td>
                        <td className="px-4 py-2 text-right text-neutral-700">{row.completion}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-64 items-center justify-center text-sm text-neutral-400">
      Not enough data yet.
    </div>
  );
}
