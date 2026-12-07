// File-backed store for the Internship Tracker module (single-user, local).
// Mirrors the original Django app's behaviour: guarded status transitions,
// follow-up overdue detection, and a stats aggregate. Data lives in
// data/tracker.json (git-ignored), seeded with demo rows on first use.
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "tracker.json");

export const STATUSES = [
  "saved", "applied", "screening", "interview", "offer",
  "accepted", "rejected", "ghosted", "archived",
];

export const ALLOWED_TRANSITIONS = {
  saved: ["applied", "archived"],
  applied: ["screening", "rejected", "ghosted", "archived"],
  screening: ["interview", "rejected", "ghosted", "archived"],
  interview: ["offer", "rejected", "ghosted", "archived"],
  offer: ["accepted", "rejected", "archived"],
  accepted: ["archived"],
  rejected: ["archived"],
  ghosted: ["archived"],
  archived: [],
};

const ACTIVE = new Set(["saved", "applied", "screening", "interview", "offer"]);

const EDITABLE = [
  "company", "role_title", "job_url", "location", "work_mode", "employment_type",
  "status", "priority", "salary_range", "contact_name", "contact_email", "notes",
  "date_applied", "deadline", "next_follow_up_date",
];

function isoDate(offsetDays = 0) {
  return new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function seedApplications() {
  const now = new Date().toISOString();
  const samples = [
    { company: "Example Labs", role_title: "Cybersecurity Intern", location: "Delhi, India", work_mode: "hybrid", employment_type: "Internship", status: "interview", priority: 1, salary_range: "₹25k/month", date_applied: isoDate(-12), next_follow_up_date: isoDate(2), deadline: isoDate(9), notes: "OA cleared. Technical interview prep: networking + Linux basics." },
    { company: "DemoSoft", role_title: "Frontend Developer Intern", location: "Remote", work_mode: "remote", employment_type: "Internship", status: "applied", priority: 1, salary_range: "₹20k/month", date_applied: isoDate(-9), next_follow_up_date: isoDate(-2), notes: "Applied via careers page. Follow up with a short, polite email (overdue demo)." },
    { company: "Sample Systems", role_title: "Django Developer Intern", location: "Bengaluru, India", work_mode: "hybrid", employment_type: "Internship", status: "screening", priority: 2, salary_range: "₹30k/month", date_applied: isoDate(-6), next_follow_up_date: isoDate(3), notes: "Recruiter screen done; take-home assignment next." },
    { company: "Placeholder PI", role_title: "Software Intern", location: "Hyderabad, India", work_mode: "onsite", employment_type: "Internship", status: "saved", priority: 3, notes: "Saved for later — application window opens next Monday." },
    { company: "Fictional Fintech", role_title: "Security Intern", location: "Mumbai, India", work_mode: "onsite", employment_type: "Internship", status: "offer", priority: 1, salary_range: "₹35k/month", date_applied: isoDate(-20), next_follow_up_date: isoDate(5), notes: "Offer received — compare stipend/timeline before accepting." },
  ];
  return samples.map((s, i) => ({
    id: i + 1, job_url: "", contact_name: "", contact_email: "",
    deadline: null, date_applied: null, next_follow_up_date: null,
    ...s, created_at: now, updated_at: now,
  }));
}

function load() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.applications)) return parsed;
  } catch (_) { /* fall through to seed */ }
  const data = { nextId: 6, applications: seedApplications() };
  save(data);
  return data;
}

function save(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf-8");
}

function enrich(app) {
  const allowed = ALLOWED_TRANSITIONS[app.status] || [];
  return {
    ...app,
    is_overdue_follow_up: Boolean(
      app.next_follow_up_date && ACTIVE.has(app.status) && app.next_follow_up_date < todayIso()
    ),
    allowed_next_statuses: [...allowed],
  };
}

function sanitize(input = {}, base = {}) {
  const out = { ...base };
  for (const field of EDITABLE) {
    if (field in input) out[field] = input[field];
  }
  out.company = String(out.company || "").trim();
  out.role_title = String(out.role_title || "").trim();
  if (!STATUSES.includes(out.status)) out.status = "saved";
  const priority = Number(out.priority);
  out.priority = priority >= 1 && priority <= 3 ? priority : 2;
  for (const field of ["date_applied", "deadline", "next_follow_up_date"]) {
    const v = out[field];
    out[field] = typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
  }
  return out;
}

export function listApplications({ status, search, overdue } = {}) {
  let apps = load().applications.map(enrich);
  if (status) apps = apps.filter((a) => a.status === status);
  if (search) {
    const q = search.toLowerCase();
    apps = apps.filter((a) => a.company.toLowerCase().includes(q) || a.role_title.toLowerCase().includes(q));
  }
  if (overdue) apps = apps.filter((a) => a.is_overdue_follow_up);
  return apps.sort((a, b) => (b.updated_at || "").localeCompare(a.updated_at || ""));
}

export function getApplication(id) {
  const app = load().applications.find((a) => a.id === Number(id));
  return app ? enrich(app) : null;
}

export function createApplication(input) {
  const data = load();
  const now = new Date().toISOString();
  const app = sanitize(input, {
    company: "", role_title: "", status: "saved", priority: 2, work_mode: "unspecified",
  });
  if (!app.company || !app.role_title) {
    throw new Error("company and role_title are required");
  }
  const record = { ...app, id: data.nextId++, created_at: now, updated_at: now };
  data.applications.push(record);
  save(data);
  return enrich(record);
}

export function updateApplication(id, input) {
  const data = load();
  const idx = data.applications.findIndex((a) => a.id === Number(id));
  if (idx === -1) return null;
  const updated = sanitize(input, data.applications[idx]);
  updated.updated_at = new Date().toISOString();
  data.applications[idx] = updated;
  save(data);
  return enrich(updated);
}

export function deleteApplication(id) {
  const data = load();
  const before = data.applications.length;
  data.applications = data.applications.filter((a) => a.id !== Number(id));
  if (data.applications.length === before) return false;
  save(data);
  return true;
}

export function transitionApplication(id, target) {
  const data = load();
  const idx = data.applications.findIndex((a) => a.id === Number(id));
  if (idx === -1) return { error: "not_found" };
  const app = data.applications[idx];
  if (!STATUSES.includes(target)) return { error: "unknown_status", target };
  const allowed = ALLOWED_TRANSITIONS[app.status] || [];
  if (!allowed.includes(target)) return { error: "invalid_transition", allowed, from: app.status, target };
  app.status = target;
  if (target === "applied" && !app.date_applied) app.date_applied = todayIso();
  app.updated_at = new Date().toISOString();
  save(data);
  return { app: enrich(app) };
}

export function trackerStats() {
  const apps = load().applications.map(enrich);
  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const a of apps) if (byStatus[a.status] !== undefined) byStatus[a.status]++;
  const weekAgo = isoDate(-7);
  const overdue = apps
    .filter((a) => a.is_overdue_follow_up)
    .sort((a, b) => (a.next_follow_up_date || "").localeCompare(b.next_follow_up_date || ""));
  return {
    total: apps.length,
    by_status: byStatus,
    in_process: byStatus.applied + byStatus.screening + byStatus.interview,
    interviews: byStatus.interview,
    offers: byStatus.offer,
    applied_this_week: apps.filter((a) => a.date_applied && a.date_applied >= weekAgo).length,
    overdue_follow_ups: overdue,
    overdue_count: overdue.length,
  };
}
