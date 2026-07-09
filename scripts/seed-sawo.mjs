// Seed script: clears any "SAWO PROJECT" and loads the real tracker data.
// Run:  node scripts/seed-sawo.mjs
import { createClient } from "@libsql/client";
import { nanoid } from "nanoid";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env.local (same approach as drizzle.config.ts)
const envPath = path.resolve(__dirname, "..", ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf-8").split("\n")) {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m && !process.env[m[1].trim()]) process.env[m[1].trim()] = m[2].trim();
  }
}

const client = createClient({
  url: process.env.TURSO_DATABASE_URL,
  authToken: process.env.TURSO_AUTH_TOKEN,
});

const STATUS_OPTIONS = [
  { value: "not_started", label: "Not Started", color: "bg-neutral-200 text-neutral-700" },
  { value: "working_on_it", label: "Working on it", color: "bg-orange-100 text-orange-700" },
  { value: "done", label: "Done", color: "bg-green-100 text-green-700" },
  { value: "blocked", label: "Blocked", color: "bg-red-100 text-red-700" },
  { value: "on_hold", label: "On Hold", color: "bg-yellow-100 text-yellow-700" },
];
const PRIORITY_OPTIONS = [
  { value: "low", label: "Low", color: "bg-blue-100 text-blue-700" },
  { value: "medium", label: "Medium", color: "bg-orange-100 text-orange-700" },
  { value: "high", label: "High", color: "bg-red-100 text-red-700" },
];
const ASSIGNEE_OPTIONS = [
  { value: "AM", label: "AM", color: "bg-purple-100 text-purple-700" },
  { value: "AD", label: "AD", color: "bg-teal-100 text-teal-700" },
  { value: "JR", label: "JR", color: "bg-pink-100 text-pink-700" },
];

// key, label, type, options
const COLUMNS = [
  ["task", "Task", "text", null],
  ["assignee", "Assignee", "multi_select", ASSIGNEE_OPTIONS],
  ["status", "Status", "select", STATUS_OPTIONS],
  ["start_date", "Start Date", "date", null],
  ["due_date", "Due Date", "date", null],
  ["end_date", "End Date", "date", null],
  ["priority", "Priority", "select", PRIORITY_OPTIONS],
  ["file_link", "File / Link", "link", null],
  ["latest_update", "Latest Update", "text", null],
  ["next_action", "Next Action", "text", null],
  ["last_updated", "Last Updated", "date", null],
  ["completion", "Completion", "percent", null],
];

// [task, assignee[], status, start, due, end, priority, latest_update, next_action, last_updated, completion]
const ROWS = [
  ["Overtime Canteen Management", ["AM"], "done", "2026-06-17", "2026-06-24", "2026-06-24", "medium", "Completed", "Archive after final check", "2026-06-24", 100],
  ["Coffee Canteen Management", ["AM"], "done", "2026-06-17", "2026-06-22", "2026-06-22", "medium", "Completed", "No action", "2026-06-22", 100],
  ["Serial Number Automation", ["AD"], "working_on_it", "2026-06-23", "2026-06-26", "", "high", "In progress", "Test and deploy w/ test feature", "2026-07-07", 50],
  ["Sauna calculator update", ["JR"], "working_on_it", "2026-06-21", "2026-07-01", "", "medium", "Updating calculations", "Review formula accuracy", "2026-06-26", 50],
  ["Chatbot (SAWO Sauna support)", ["JR"], "working_on_it", "2026-06-20", "2026-06-25", "", "medium", "Needs content review", "Check chatbot answers", "2026-06-25", 50],
  ["Biometric System V2", ["AM"], "working_on_it", "2026-06-26", "", "", "medium", "Scope still open", "Define next milestone", "2026-06-26", 50],
  ["CAD Generator", ["JR"], "blocked", "2026-06-21", "2026-06-30", "2026-06-30", "medium", "Developer testing", "hold {The Result need to match", "2026-06-26", 25],
  ["HR Automations", ["AD"], "not_started", "", "", "", "low", "Sit and consult HR", "Assign exact requirement", "2026-07-02", 0],
  ["Host Server Serial Number Automation", ["AM"], "working_on_it", "2026-07-06", "2026-07-08", "", "medium", "Setting up the server", "Continue Setting up", "2026-07-08", 50],
  ["Sub-domain CartonSale.myshopify.com", ["AM"], "done", "2026-07-07", "2026-07-07", "", "high", "Setting up the sub-domain", "Manage the design and post products", "2026-07-07", 100],
  ["Sub-domain shop.sawo.com", ["AM"], "done", "2026-07-06", "2026-07-07", "", "medium", "Setting up the sub-domain connection to Sawo.com", "Manage the design and post products", "2026-07-07", 100],
  ["Shop.sawo.com", ["JR"], "on_hold", "2026-07-06", "", "", null, "On Hold", "", "2026-07-07", 0],
  ["CartonSale.myshopify.com", ["JR"], "working_on_it", "2026-07-08", "", "", null, "", "", "2026-07-08", 50],
  ["Translations", ["JR"], "working_on_it", "2026-07-06", "", "", null, "API (Optional if we want to rely on a context aware AI for good translations)", "", "2026-07-06", 50],
];

async function main() {
  // 1. Delete existing SAWO PROJECT(s) + children
  const existing = await client.execute({
    sql: "SELECT id FROM projects WHERE name = ?",
    args: ["SAWO PROJECT"],
  });
  for (const row of existing.rows) {
    const pid = row.id;
    await client.execute({ sql: "DELETE FROM tasks WHERE project_id = ?", args: [pid] });
    await client.execute({ sql: "DELETE FROM columns WHERE project_id = ?", args: [pid] });
    await client.execute({ sql: "DELETE FROM projects WHERE id = ?", args: [pid] });
  }

  // 2. Create project
  const projectId = nanoid();
  const nowIso = new Date().toISOString();
  await client.execute({
    sql: 'INSERT INTO projects (id, name, description, pinned, groups, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    args: [projectId, "SAWO PROJECT", "SAWO internal project tracker", 1, JSON.stringify(["To-Do"]), nowIso, nowIso],
  });

  // 3. Columns
  for (let i = 0; i < COLUMNS.length; i++) {
    const [key, label, type, options] = COLUMNS[i];
    await client.execute({
      sql: 'INSERT INTO columns (id, project_id, "key", label, type, options, "order", visible) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      args: [nanoid(), projectId, key, label, type, options ? JSON.stringify(options) : null, i, 1],
    });
  }

  // 4. Tasks
  let order = 0;
  for (const r of ROWS) {
    const [task, assignee, status, start, due, end, priority, latest, next, lastUpdated, completion] = r;
    const values = {
      task,
      assignee,
      status,
      start_date: start || null,
      due_date: due || null,
      end_date: end || null,
      priority: priority || null,
      file_link: null,
      latest_update: latest || null,
      next_action: next || null,
      last_updated: lastUpdated || null,
      completion,
    };
    const createdAt = start ? `${start}T09:00:00.000Z` : nowIso;
    const updatedAt = lastUpdated ? `${lastUpdated}T09:00:00.000Z` : nowIso;
    await client.execute({
      sql: 'INSERT INTO tasks (id, project_id, group_name, group_order, "order", "values", created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      args: [nanoid(), projectId, "To-Do", 0, order++, JSON.stringify(values), createdAt, updatedAt],
    });
  }

  console.log(`SAWO loaded (${ROWS.length} tasks), project id ${projectId}`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
