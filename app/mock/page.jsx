"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const METHOD_CLASSES = {
  GET: "m-get",
  POST: "m-post",
  PUT: "m-put",
  PATCH: "m-patch",
  DELETE: "m-delete",
};

export default function MockAdmin() {
  const [routes, setRoutes] = useState([]);
  const [logs, setLogs] = useState([]);
  const [form, setForm] = useState({ method: "GET", path: "/api/ping", status: "200", delay_ms: "0", body: '{"pong": true}' });
  const [gqlQuery, setGqlQuery] = useState("{ hello }");
  const [gqlOut, setGqlOut] = useState("// response appears here");
  const [notice, setNotice] = useState(null);

  const loadRoutes = useCallback(async () => {
    const res = await fetch("/api/__admin/routes");
    const data = await res.json().catch(() => ({}));
    setRoutes(data.routes || []);
  }, []);

  const loadLogs = useCallback(async () => {
    const res = await fetch("/api/__admin/requests");
    const data = await res.json().catch(() => ({}));
    setLogs(data.requests || []);
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([loadRoutes(), loadLogs()]);
  }, [loadRoutes, loadLogs]);

  useEffect(() => {
    refresh();
    const t = setInterval(loadLogs, 4000);
    return () => clearInterval(t);
  }, [refresh, loadLogs]);

  async function addRoute(e) {
    e.preventDefault();
    setNotice(null);
    let jsonBody = null;
    if (form.body.trim()) {
      try {
        jsonBody = JSON.parse(form.body);
      } catch (err) {
        setNotice(`Body is not valid JSON: ${err.message}`);
        return;
      }
    }
    const route = {
      method: form.method,
      path: form.path.trim(),
      status: Number(form.status || 200),
      delay_ms: Number(form.delay_ms || 0),
    };
    if (jsonBody !== null) route.json = jsonBody;
    const res = await fetch("/api/__admin/routes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(route),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      setNotice(`Added ${route.method} ${route.path}`);
      loadRoutes();
    } else {
      setNotice(`Failed: ${data.error || res.status}`);
    }
  }

  async function deleteRoute(id) {
    await fetch(`/api/__admin/routes/${encodeURIComponent(id)}`, { method: "DELETE" });
    loadRoutes();
  }

  async function resetRoutes() {
    await fetch("/api/__admin/reset", { method: "POST" });
    refresh();
  }

  async function sendGraphql() {
    const res = await fetch("/api/graphql", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query: gqlQuery }),
    });
    const data = await res.json().catch(() => ({}));
    setGqlOut(JSON.stringify(data, null, 2));
    loadLogs();
  }

  return (
    <main className="wrap">
      <Link href="/" className="back-link">← Dev Suite home</Link>
      <header className="top" style={{ marginTop: 10 }}>
        <div>
          <div className="eyebrow">Module 03 · Dev Tool</div>
          <h1>🧪 <span className="pro-gradient-text">Mock API Admin</span></h1>
          <p className="sub">
            Zero-config mock REST/GraphQL endpoints under <code>/api/*</code> — add routes, watch the
            request log, and test GraphQL fields without touching a backend.
          </p>
        </div>
      </header>

      <section className="panel">
        <h2>Add a mock route</h2>
        <form onSubmit={addRoute}>
          <div className="row-inline">
            <div>
              <label htmlFor="m-method">Method</label>
              <select id="m-method" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
                {["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="m-path">Path (supports {"{param}"})</label>
              <input id="m-path" value={form.path} onChange={(e) => setForm({ ...form, path: e.target.value })} placeholder="/api/users/{id}" />
            </div>
            <div>
              <label htmlFor="m-status">Status</label>
              <input id="m-status" type="number" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} />
            </div>
            <div>
              <label htmlFor="m-delay">Delay ms</label>
              <input id="m-delay" type="number" value={form.delay_ms} onChange={(e) => setForm({ ...form, delay_ms: e.target.value })} />
            </div>
          </div>
          <label htmlFor="m-body">JSON response body</label>
          <textarea id="m-body" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          <div style={{ marginTop: 12, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <button type="submit">Add route</button>
            <button type="button" className="ghost" onClick={resetRoutes}>Reset sample routes</button>
            {notice && <span className="msg" style={{ marginTop: 0 }}>{notice}</span>}
          </div>
          <p className="empty" style={{ paddingBottom: 0 }}>
            Tip: use <code>{"{param:name}"}</code> in the body to echo path params. Try{" "}
            <code>GET /api/users/42</code> after adding, or hit the seeded <code>GET /api/health</code>.
          </p>
        </form>
      </section>

      <section className="panel">
        <h2>Routes ({routes.length})</h2>
        <div style={{ overflowX: "auto" }}>
          <table className="mock-table">
            <thead>
              <tr><th>Method</th><th>Path</th><th>Status</th><th>Delay</th><th></th></tr>
            </thead>
            <tbody>
              {routes.map((r) => (
                <tr key={r.id}>
                  <td className={`mock-method ${METHOD_CLASSES[r.method] || ""}`}>{r.method}</td>
                  <td>
                    <code>{r.path}</code>
                    {r.graphql_field ? <span style={{ color: "var(--text-muted)" }}> · GraphQL: {r.graphql_field}</span> : null}
                  </td>
                  <td>{r.status || 200}</td>
                  <td>{r.delay_ms || 0}</td>
                  <td>
                    <button type="button" className="ghost" onClick={() => deleteRoute(r.id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {routes.length === 0 && (
                <tr><td colSpan={5} className="empty">No routes yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel">
        <h2>GraphQL tester</h2>
        <p className="empty" style={{ paddingTop: 0 }}>
          Field routing: the first field in your query is matched against routes with{" "}
          <code>graphql_field</code> set. Try <code>{"{ hello }"}</code> or <code>{"{ __schema }"}</code> — also available at{" "}
          <code>POST /graphql</code>.
        </p>
        <label htmlFor="gql-q">Query</label>
        <textarea id="gql-q" value={gqlQuery} onChange={(e) => setGqlQuery(e.target.value)} />
        <div style={{ marginTop: 10 }}>
          <button type="button" onClick={sendGraphql}>Send to /api/graphql</button>
        </div>
        <pre className="mock-out">{gqlOut}</pre>
      </section>

      <section className="panel">
        <div className="toolbar">
          <h2 style={{ margin: 0 }}>Request log</h2>
          <button type="button" className="ghost" onClick={loadLogs}>Refresh</button>
          <button
            type="button"
            className="ghost"
            onClick={async () => { await fetch("/api/__admin/requests", { method: "DELETE" }); loadLogs(); }}
          >
            Clear log
          </button>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="mock-table">
            <thead>
              <tr><th>Time</th><th>Method</th><th>Path</th><th>Status</th><th>ms</th></tr>
            </thead>
            <tbody>
              {logs.map((r, i) => (
                <tr key={i}>
                  <td>{String(r.time).replace("T", " ").slice(0, 19)}</td>
                  <td className={`mock-method ${METHOD_CLASSES[r.method] || ""}`}>{r.method}</td>
                  <td><code>{r.path}</code></td>
                  <td>{r.status}</td>
                  <td>{r.duration_ms}</td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr><td colSpan={5} className="empty">No requests yet — hit a mock endpoint.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <p className="footer">Dev Suite · Mock module · Routes persist in data/mocks.json</p>
    </main>
  );
}
