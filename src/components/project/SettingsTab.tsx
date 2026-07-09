"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Check, ChevronUp, ChevronDown } from "lucide-react";
import toast from "react-hot-toast";
import type { Column, Project, SelectOption } from "@/lib/db/schema";
import { COLOR_CHOICES } from "@/lib/colors";
import { STATUS_KEY } from "@/lib/template";
import { ConfirmDeleteModal } from "@/components/ConfirmDeleteModal";
import { deleteProject, updateColumn, updateProject } from "@/lib/actions";
import { THEMES, type ProjectTheme, type ThemeTokens } from "@/lib/theme";

export function SettingsTab({
  project,
  columns,
  theme = THEMES.neutral,
}: {
  project: Project;
  columns: Column[];
  theme?: ThemeTokens;
}) {
  const router = useRouter();
  const [savingTheme, setSavingTheme] = useState(false);

  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description ?? "");
  const [savingProject, setSavingProject] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const assigneeColumn =
    columns.find((c) => c.key === "assignee" || c.key === "owner") ??
    columns.find((c) => c.type === "multi_select");

  const [members, setMembers] = useState<SelectOption[]>(assigneeColumn?.options ?? []);
  const [newMember, setNewMember] = useState("");
  const [savingMembers, setSavingMembers] = useState(false);

  const statusColumn = columns.find((c) => c.key === STATUS_KEY);
  const [statuses, setStatuses] = useState<SelectOption[]>(statusColumn?.options ?? []);
  const [newStatus, setNewStatus] = useState("");
  const [savingStatuses, setSavingStatuses] = useState(false);

  const firstTextColumn = columns.find((c) => c.type === "text");
  const CARD_FIELD_OPTIONS = [
    ...columns
      .filter((c) => c.key !== STATUS_KEY && c.key !== firstTextColumn?.key)
      .map((c) => ({ key: c.key, label: c.label })),
    { key: "__due_date__", label: "Due date" },
    { key: "__health__", label: "Health" },
  ];
  const DEFAULT_CARD_FIELDS = ["assignee", "owner", "priority", "__due_date__", "__health__"];
  const [cardFields, setCardFields] = useState<string[]>(
    project.kanbanCardFields ?? DEFAULT_CARD_FIELDS
  );
  const [savingCardFields, setSavingCardFields] = useState(false);

  async function handleSetTheme(next: ProjectTheme) {
    setSavingTheme(true);
    try {
      await updateProject(project.id, { theme: next });
      toast.success("Theme updated");
      router.refresh();
    } finally {
      setSavingTheme(false);
    }
  }

  async function handleSaveProject() {
    if (!name.trim()) return;
    setSavingProject(true);
    try {
      await updateProject(project.id, { name: name.trim(), description: description.trim() });
      toast.success("Project updated");
      router.refresh();
    } finally {
      setSavingProject(false);
    }
  }

  async function persistMembers(next: SelectOption[]) {
    setMembers(next);
    if (!assigneeColumn) return;
    setSavingMembers(true);
    try {
      await updateColumn(assigneeColumn.id, { options: next });
      router.refresh();
    } finally {
      setSavingMembers(false);
    }
  }

  function addMember() {
    const label = newMember.trim();
    if (!label) return;
    const value = label.toLowerCase().replace(/\s+/g, "_");
    if (members.some((m) => m.value === value)) {
      toast.error("That member already exists");
      return;
    }
    const color = COLOR_CHOICES[members.length % COLOR_CHOICES.length];
    persistMembers([...members, { value, label, color }]);
    setNewMember("");
  }

  function renameMember(value: string, label: string) {
    persistMembers(members.map((m) => (m.value === value ? { ...m, label } : m)));
  }

  function recolorMember(value: string, color: string) {
    persistMembers(members.map((m) => (m.value === value ? { ...m, color } : m)));
  }

  function removeMember(value: string) {
    if (!confirm("Remove this member? Existing tasks keep the raw value until reassigned.")) return;
    persistMembers(members.filter((m) => m.value !== value));
  }

  async function handleDeleteConfirmed() {
    setConfirmingDelete(false);
    await deleteProject(project.id);
    toast.success("Project deleted");
    router.push("/projects");
  }

  async function persistStatuses(next: SelectOption[]) {
    setStatuses(next);
    if (!statusColumn) return;
    setSavingStatuses(true);
    try {
      await updateColumn(statusColumn.id, { options: next });
      router.refresh();
    } finally {
      setSavingStatuses(false);
    }
  }

  function addStatus() {
    const label = newStatus.trim();
    if (!label) return;
    const value = label.toLowerCase().replace(/\s+/g, "_");
    if (statuses.some((s) => s.value === value)) {
      toast.error("That status already exists");
      return;
    }
    const color = COLOR_CHOICES[statuses.length % COLOR_CHOICES.length];
    persistStatuses([...statuses, { value, label, color }]);
    setNewStatus("");
  }

  function renameStatus(value: string, label: string) {
    persistStatuses(statuses.map((s) => (s.value === value ? { ...s, label } : s)));
  }

  function recolorStatus(value: string, color: string) {
    persistStatuses(statuses.map((s) => (s.value === value ? { ...s, color } : s)));
  }

  function removeStatus(value: string) {
    if (!confirm("Remove this column? Existing tasks keep the raw value until reassigned.")) return;
    persistStatuses(statuses.filter((s) => s.value !== value));
  }

  function moveStatus(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= statuses.length) return;
    const next = [...statuses];
    [next[index], next[target]] = [next[target], next[index]];
    persistStatuses(next);
  }

  async function persistCardFields(next: string[]) {
    setCardFields(next);
    setSavingCardFields(true);
    try {
      await updateProject(project.id, { kanbanCardFields: next });
      router.refresh();
    } finally {
      setSavingCardFields(false);
    }
  }

  function toggleCardField(key: string) {
    const next = cardFields.includes(key)
      ? cardFields.filter((k) => k !== key)
      : [...cardFields, key];
    persistCardFields(next);
  }

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      {/* Project details */}
      <section className={`rounded-2xl border p-5 shadow-sm ${theme.surfaceBorder} ${theme.surfaceBg}`}>
        <h3 className={`mb-4 text-sm font-semibold ${theme.textPrimary}`}>Project details</h3>
        <div className="flex flex-col gap-3">
          <div>
            <label className={`mb-1 block text-xs font-medium ${theme.textMuted}`}>Project name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={`w-full rounded-lg border px-3 py-2 text-sm outline-none ${theme.surfaceBorder} bg-transparent ${theme.textPrimary} focus:ring-2 focus:ring-neutral-200`}
            />
          </div>
          <div>
            <label className={`mb-1 block text-xs font-medium ${theme.textMuted}`}>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className={`w-full resize-none rounded-lg border px-3 py-2 text-sm outline-none ${theme.surfaceBorder} bg-transparent ${theme.textPrimary} focus:ring-2 focus:ring-neutral-200`}
            />
          </div>
          <div>
            <button
              onClick={handleSaveProject}
              disabled={savingProject || !name.trim()}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${theme.accentBg} ${theme.accentBgHover} ${theme.accentText}`}
            >
              {savingProject ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className={`rounded-2xl border p-5 shadow-sm ${theme.surfaceBorder} ${theme.surfaceBg}`}>
        <div className="mb-1 flex items-center justify-between">
          <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>Appearance</h3>
          {savingTheme && <span className={`text-xs ${theme.textMuted}`}>Saving…</span>}
        </div>
        <p className={`mb-4 text-xs ${theme.textMuted}`}>
          Pick a color theme for this project. It applies to buttons, tabs, and the Kanban board.
        </p>
        <div className="flex flex-wrap gap-3">
          {(Object.keys(THEMES) as ProjectTheme[]).map((key) => {
            const t = THEMES[key];
            const active = (project.theme ?? "neutral") === key;
            return (
              <button
                key={key}
                onClick={() => handleSetTheme(key)}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                  active ? `${t.tabActiveBorder} ${theme.surfaceBg}` : `${theme.surfaceBorder} ${theme.surfaceBg} hover:opacity-80`
                }`}
              >
                <span className={`h-4 w-4 rounded-full ${t.swatch}`} />
                <span className={theme.textPrimary}>{t.label}</span>
                {active && <Check className="h-3.5 w-3.5" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Team */}
      <section className={`rounded-2xl border p-5 shadow-sm ${theme.surfaceBorder} ${theme.surfaceBg}`}>
        <div className="mb-1 flex items-center justify-between">
          <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>Team</h3>
          {savingMembers && <span className={`text-xs ${theme.textMuted}`}>Saving…</span>}
        </div>
        <p className={`mb-4 text-xs ${theme.textMuted}`}>
          People who can be assigned to tasks. Edit a name, pick a color, or remove someone.
        </p>

        {!assigneeColumn ? (
          <p className={`text-sm ${theme.textMuted}`}>
            This project has no Assignee column. Add a multi-select column named &quot;Assignee&quot; from the
            table&apos;s Manage columns panel.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {members.map((m) => (
              <div key={m.value} className="flex items-center gap-2 rounded-lg border border-neutral-100 p-2">
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${m.color}`}>
                  {m.label || "—"}
                </span>
                <input
                  value={m.label}
                  onChange={(e) => setMembers((ms) => ms.map((x) => (x.value === m.value ? { ...x, label: e.target.value } : x)))}
                  onBlur={(e) => renameMember(m.value, e.target.value.trim() || m.label)}
                  className="min-w-0 flex-1 rounded-md border border-transparent px-2 py-1 text-sm outline-none hover:border-neutral-200 focus:border-neutral-400"
                />
                <div className="flex shrink-0 items-center gap-1">
                  {COLOR_CHOICES.map((c) => (
                    <button
                      key={c}
                      onClick={() => recolorMember(m.value, c)}
                      className={`h-5 w-5 rounded-full ${c.split(" ")[0]} flex items-center justify-center ring-1 ring-inset ring-black/5`}
                      title="Set color"
                    >
                      {m.color === c && <Check className="h-3 w-3 text-neutral-700" />}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => removeMember(m.value)}
                  className="shrink-0 rounded-md p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                  title="Remove"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}

            <div className="mt-2 flex gap-2">
              <input
                value={newMember}
                onChange={(e) => setNewMember(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addMember()}
                placeholder="Add member (e.g. initials or name)"
                className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-200"
              />
              <button
                onClick={addMember}
                disabled={!newMember.trim()}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition disabled:opacity-50 ${theme.accentBg} ${theme.accentBgHover} ${theme.accentText}`}
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Kanban board */}
      <section className={`rounded-2xl border p-5 shadow-sm ${theme.surfaceBorder} ${theme.surfaceBg}`}>
        <div className="mb-1 flex items-center justify-between">
          <h3 className={`text-sm font-semibold ${theme.textPrimary}`}>Kanban board</h3>
          {(savingStatuses || savingCardFields) && <span className={`text-xs ${theme.textMuted}`}>Saving…</span>}
        </div>
        <p className={`mb-4 text-xs ${theme.textMuted}`}>
          Columns on the Kanban board come from the Status field. Recolor, rename, reorder, add, or
          remove columns here.
        </p>

        {!statusColumn ? (
          <p className={`text-sm ${theme.textMuted}`}>
            This project has no Status column, so it has no Kanban board.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {statuses.map((s, idx) => (
              <div key={s.value} className="flex items-center gap-2 rounded-lg border border-neutral-100 p-2">
                <div className="flex flex-col">
                  <button
                    disabled={idx === 0}
                    onClick={() => moveStatus(idx, -1)}
                    className="text-neutral-300 hover:text-neutral-600 disabled:opacity-30"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    disabled={idx === statuses.length - 1}
                    onClick={() => moveStatus(idx, 1)}
                    className="text-neutral-300 hover:text-neutral-600 disabled:opacity-30"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${s.color}`}>
                  {s.label || "—"}
                </span>
                <input
                  value={s.label}
                  onChange={(e) => setStatuses((ss) => ss.map((x) => (x.value === s.value ? { ...x, label: e.target.value } : x)))}
                  onBlur={(e) => renameStatus(s.value, e.target.value.trim() || s.label)}
                  className="min-w-0 flex-1 rounded-md border border-transparent px-2 py-1 text-sm outline-none hover:border-neutral-200 focus:border-neutral-400"
                />
                <div className="flex shrink-0 items-center gap-1">
                  {COLOR_CHOICES.map((c) => (
                    <button
                      key={c}
                      onClick={() => recolorStatus(s.value, c)}
                      className={`h-5 w-5 rounded-full ${c.split(" ")[0]} flex items-center justify-center ring-1 ring-inset ring-black/5`}
                      title="Set color"
                    >
                      {s.color === c && <Check className="h-3 w-3 text-neutral-700" />}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => removeStatus(s.value)}
                  className="shrink-0 rounded-md p-1.5 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                  title="Remove"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}

            <div className="mt-2 flex gap-2">
              <input
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addStatus()}
                placeholder="Add column (e.g. In Review)"
                className="flex-1 rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-200"
              />
              <button
                onClick={addStatus}
                disabled={!newStatus.trim()}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition disabled:opacity-50 ${theme.accentBg} ${theme.accentBgHover} ${theme.accentText}`}
              >
                <Plus className="h-4 w-4" /> Add
              </button>
            </div>

            <div className={`mt-4 border-t pt-4 ${theme.surfaceBorder}`}>
              <div className={`mb-2 text-xs font-medium uppercase tracking-wide ${theme.textMuted}`}>
                Show on cards
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {CARD_FIELD_OPTIONS.map((f) => (
                  <label key={f.key} className={`flex items-center gap-1.5 text-sm ${theme.textPrimary}`}>
                    <input
                      type="checkbox"
                      checked={cardFields.includes(f.key)}
                      onChange={() => toggleCardField(f.key)}
                      className="h-3.5 w-3.5 rounded border-neutral-300"
                    />
                    {f.label}
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Danger zone */}
      <section className="rounded-2xl border border-red-200 bg-red-50/50 p-5">
        <h3 className="mb-1 text-sm font-semibold text-red-700">Danger zone</h3>
        <p className="mb-4 text-xs text-red-600/80">
          Deleting a project permanently removes the project and all of its tasks.
        </p>
        <button
          onClick={() => setConfirmingDelete(true)}
          className="flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-600 hover:text-white"
        >
          <Trash2 className="h-4 w-4" /> Delete project
        </button>
      </section>

      {confirmingDelete && (
        <ConfirmDeleteModal
          title="Delete project"
          description={`This permanently removes "${project.name}" and all of its tasks. This cannot be undone.`}
          confirmText={`Delete ${project.name}`}
          onConfirm={handleDeleteConfirmed}
          onClose={() => setConfirmingDelete(false)}
          theme={theme}
        />
      )}
    </div>
  );
}
