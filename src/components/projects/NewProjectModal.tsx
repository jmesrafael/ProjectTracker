"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, LayoutTemplate, FileText } from "lucide-react";
import toast from "react-hot-toast";
import { createProject } from "@/lib/actions";

export function NewProjectModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"choose" | "details">("choose");
  const [template, setTemplate] = useState<"default" | "blank">("default");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [creating, setCreating] = useState(false);

  function close() {
    setOpen(false);
    setStep("choose");
    setName("");
    setDescription("");
    setTemplate("default");
  }

  function chooseTemplate(t: "default" | "blank") {
    setTemplate(t);
    setStep("details");
  }

  async function handleCreate() {
    if (!name.trim()) return;
    setCreating(true);
    try {
      const id = await createProject({ name: name.trim(), description: description.trim(), template });
      toast.success("Project created");
      close();
      router.push(`/projects/${id}`);
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700"
      >
        + New Project
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-neutral-900">
                {step === "choose" ? "New Project" : "Project Details"}
              </h2>
              <button onClick={close} className="text-neutral-400 hover:text-neutral-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            {step === "choose" && (
              <div className="flex flex-col gap-3">
                <button
                  onClick={() => chooseTemplate("default")}
                  className="flex items-start gap-3 rounded-xl border border-neutral-200 p-4 text-left transition hover:border-neutral-400 hover:bg-neutral-50"
                >
                  <LayoutTemplate className="mt-0.5 h-5 w-5 text-neutral-600" />
                  <div>
                    <div className="text-sm font-medium text-neutral-900">Start from a template</div>
                    <div className="text-xs text-neutral-500">
                      Pre-built columns: Owner, Status, Dates, Priority, Completion, and more.
                    </div>
                  </div>
                </button>
                <button
                  onClick={() => chooseTemplate("blank")}
                  className="flex items-start gap-3 rounded-xl border border-neutral-200 p-4 text-left transition hover:border-neutral-400 hover:bg-neutral-50"
                >
                  <FileText className="mt-0.5 h-5 w-5 text-neutral-600" />
                  <div>
                    <div className="text-sm font-medium text-neutral-900">Start blank</div>
                    <div className="text-xs text-neutral-500">
                      Just Task Name and Status — build it out yourself.
                    </div>
                  </div>
                </button>
              </div>
            )}

            {step === "details" && (
              <div className="flex flex-col gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-600">Project name</label>
                  <input
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Website Redesign"
                    className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-200"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-neutral-600">
                    Description (optional)
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={2}
                    className="w-full resize-none rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-neutral-500 focus:ring-2 focus:ring-neutral-200"
                  />
                </div>
                <div className="mt-2 flex justify-between">
                  <button
                    onClick={() => setStep("choose")}
                    className="rounded-lg px-3 py-2 text-sm text-neutral-500 hover:bg-neutral-100"
                  >
                    Back
                  </button>
                  <button
                    onClick={handleCreate}
                    disabled={!name.trim() || creating}
                    className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-neutral-700 disabled:opacity-50"
                  >
                    {creating ? "Creating..." : "Create Project"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
