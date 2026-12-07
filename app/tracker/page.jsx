"use client";

import { useCallback, useEffect, useState } from "react";

const API = ""; // same-origin API routes under /api/tracker/applications

const STATUSES = [
  "saved",
  "applied",
  "screening",
  "interview",
  "offer",
  "accepted",
  "rejected",
  "ghosted",
  "archived",
];

const EMPTY_FORM = {
  company: "",
  role_title: "",
  job_url: "",
  location: "",
  work_mode: "unspecified",
  employment_type: "Internship",
  status: "saved",
  priority: "2",
  salary_range: "",
  date_applied: "",
  deadline: "",
  next_follow_up_date: "",
  notes: "",
};

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = data?.detail || `Request failed (${res.status})`;
    throw new Error(detail);
  }
  return data;
}

function unwrapList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
}

export default function Home() {
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [filter, setFilter] = useState("all");
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [nextStatus, setNextStatus] = useState({});

  const load = useCallback(async (statusFilter) => {
    setLoading(true);
    setError(null);
    try {
      const qs = statusFilter && statusFilter !== "all" ? `?status=${statusFilter}` : "";
      const [appsData, statsData] = await Promise.all([
        apiFetch(`/api/tracker/applications${qs}`),
        apiFetch("/api/tracker/applications/stats"),
      ]);
      setApplications(unwrapList(appsData));
      setStats(statsData);
    } catch (err) {
      setError(
        `Could not reach the API. Is the Dev Suite server running? (${err.message})`
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setForm((f) => ({ ...f, date_applied: new Date().toISOString().slice(0, 10) }));
  }, []);

  useEffect(() => {
    load(filter);
  }, [filter, load]);

  async function onCreate(e) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    const payload = { ...form, priority: Number(form.priority) || 2 };
    for (const field of ["date_applied", "deadline", "next_follow_up_date"]) {
      if (!payload[field]) payload[field] = null;
    }
    try {
      await apiFetch("/api/tracker/applications", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setNotice(`Added ${form.role_title || "application"} at ${form.company}.`);
      setForm({ ...EMPTY_FORM, date_applied: new Date().toISOString().slice(0, 10) });
      await load(filter);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function onTransition(app) {
    const target = nextStatus[app.id] || app.allowed_next_statuses?.[0];
    if (!target) return;
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`/api/tracker/applications/${app.id}/transition`, {
        method: "POST",
        body: JSON.stringify({ status: target }),
      });
      setNotice(`Moved ${app.company} → ${target}.`);
      await load(filter);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="wrap">
      <header className="top">
        <div>
          <div className="eyebrow">Django + Next.js</div>
          <h1>🎯 <span className="pro-gradient-text">Internship Tracker</span></h1>
          <p className="sub">
            Track applications, interviews and follow-ups in one place — built to be dogfooded
            while job hunting. Overdue follow-ups surface first, not last.
          </p>
        </div>
      </header>

      {stats && (
        <section className="stats">
          <div className="stat">
            <div className="value">{stats.total}</div>
            <div className="label">Total applications</div>
          </div>
          <div className="stat blue">
            <div className="value">{stats.in_process}</div>
            <div className="label">In process</div>
          </div>
          <div className="stat">
            <div className="value">{stats.interviews}</div>
            <div className="label">Interviews</div>
          </div>
          <div className="stat green">
            <div className="value">{stats.offers}</div>
            <div className="label">Offers</div>
          </div>
          <div className="stat alert">
            <div className="value">{stats.overdue_count}</div>
            <div className="label">Overdue follow-ups</div>
          </div>
        </section>
      )}

      <section className="panel">
        <h2>Add application</h2>
        <form className="addgrid" onSubmit={onCreate}>
          <div>
            <label htmlFor="company">Company *</label>
            <input id="company" required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          </div>
          <div>
            <label htmlFor="role_title">Role *</label>
            <input id="role_title" required value={form.role_title} onChange={(e) => setForm({ ...form, role_title: e.target.value })} />
          </div>
          <div>
            <label htmlFor="job_url">Job URL</label>
            <input id="job_url" value={form.job_url} onChange={(e) => setForm({ ...form, job_url: e.target.value })} placeholder="https://…" />
          </div>
          <div>
            <label htmlFor="location">Location</label>
            <input id="location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
          </div>
          <div>
            <label htmlFor="work_mode">Work mode</label>
            <select id="work_mode" value={form.work_mode} onChange={(e) => setForm({ ...form, work_mode: e.target.value })}>
              <option value="unspecified">Unspecified</option>
              <option value="remote">Remote</option>
              <option value="hybrid">Hybrid</option>
              <option value="onsite">On-site</option>
            </select>
          </div>
          <div>
            <label htmlFor="status">Status</label>
            <select id="status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="priority">Priority</label>
            <select id="priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="1">High</option>
              <option value="2">Medium</option>
              <option value="3">Low</option>
            </select>
          </div>
          <div>
            <label htmlFor="salary_range">Salary / stipend</label>
            <input id="salary_range" value={form.salary_range} onChange={(e) => setForm({ ...form, salary_range: e.target.value })} placeholder="₹25k/month" />
          </div>
          <div>
            <label htmlFor="date_applied">Date applied</label>
            <input id="date_applied" type="date" value={form.date_applied} onChange={(e) => setForm({ ...form, date_applied: e.target.value })} />
          </div>
          <div>
            <label htmlFor="deadline">Deadline</label>
            <input id="deadline" type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
          </div>
          <div>
            <label htmlFor="next_follow_up_date">Follow up on</label>
            <input id="next_follow_up_date" type="date" value={form.next_follow_up_date} onChange={(e) => setForm({ ...form, next_follow_up_date: e.target.value })} />
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="notes">Notes</label>
            <textarea id="notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Recruiter, OA prep, questions to ask…" />
          </div>
          <div>
            <button type="submit" disabled={saving}>{saving ? "Adding…" : "Add application"}</button>
          </div>
        </form>
        {notice && <p className="msg ok">{notice}</p>}
        {error && <p className="msg err" role="alert">{error}</p>}
      </section>

      <section className="panel">
        <div className="toolbar">
          <h2 style={{ margin: 0 }}>Applications</h2>
          <label htmlFor="filter" style={{ margin: 0 }}>Status</label>
          <select id="filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {loading && <p className="empty">Loading applications…</p>}
        {!loading && applications.length === 0 && (
          <p className="empty">
            No applications here yet. Add one above — or seed demo data with{" "}
            <code>python manage.py seed_demo</code> in the backend.
          </p>
        )}

        {applications.map((app) => (
          <article className="app-row" key={app.id}>
            <div className="app-head">
              <div>
                <div className="app-title">
                  {app.role_title} @ {app.company}
                  {app.job_url ? (
                    <>
                      {" "}
                      <a href={app.job_url} target="_blank" rel="noreferrer" style={{ fontSize: 13 }}>↗ posting</a>
                    </>
                  ) : null}
                </div>
                <div className="app-sub">
                  {[app.location, app.work_mode, app.employment_type, app.salary_range].filter(Boolean).join(" · ")}
                  {app.priority === 1 ? " · ★ high priority" : ""}
                </div>
              </div>
              <span className={`pill ${app.status}`}>{app.status}</span>
            </div>
            <div className="app-meta">
              {app.date_applied && <span>Applied {app.date_applied}</span>}
              {app.deadline && <span>Deadline {app.deadline}</span>}
              {app.next_follow_up_date && (
                <span className={app.is_overdue_follow_up ? "overdue" : ""}>
                  Follow up {app.next_follow_up_date}
                  {app.is_overdue_follow_up ? " — overdue!" : ""}
                </span>
              )}
            </div>
            {app.notes ? <p className="app-notes">{app.notes}</p> : null}
            {app.allowed_next_statuses?.length > 0 && (
              <div className="transition">
                <label htmlFor={`next-${app.id}`} style={{ margin: 0 }}>Move to</label>
                <select
                  id={`next-${app.id}`}
                  value={nextStatus[app.id] || app.allowed_next_statuses[0]}
                  onChange={(e) => setNextStatus({ ...nextStatus, [app.id]: e.target.value })}
                >
                  {app.allowed_next_statuses.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button type="button" className="ghost" onClick={() => onTransition(app)}>
                  Update status
                </button>
              </div>
            )}
          </article>
        ))}
      </section>

      <p className="footer">
        Internship Tracker · Django REST API + Next.js · Statuses are guarded —
        you can only move forward through the pipeline (saved → applied → screening → interview → offer).
      </p>
    </main>
  );
}
