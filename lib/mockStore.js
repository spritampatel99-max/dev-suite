// File-backed mock route store + matching engine (port of mock-api-server).
// Routes live in data/mocks.json (git-ignored), seeded on first use.
// Request log is in-memory for the current server process (last 200).
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "mocks.json");

export const DEFAULT_ROUTES = [
  { id: "health", method: "GET", path: "/api/health", status: 200, json: { status: "ok", service: "dev-suite mock" } },
  { id: "users-list", method: "GET", path: "/api/users", status: 200, json: { users: [{ id: 1, name: "Asha Verma" }, { id: 2, name: "Rohan Mehta" }] } },
  { id: "users-get", method: "GET", path: "/api/users/{id}", status: 200, json: { id: "{param:id}", name: "User {param:id}" } },
  { id: "echo", method: "POST", path: "/api/echo", status: 200, echo_body: true },
  { id: "graphql-hello", method: "POST", path: "/api/graphql", status: 200, graphql_field: "hello", json: { hello: "Hello from mock GraphQL" } },
];

const requestLog = [];

export function logRequest(entry) {
  requestLog.push({ time: new Date().toISOString(), ...entry });
  if (requestLog.length > 200) requestLog.shift();
}

export function getRequestLog() {
  return [...requestLog].reverse();
}

export function clearRequestLog() {
  requestLog.length = 0;
}

function saveRoutes(routes) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(routes, null, 2), "utf-8");
}

export function loadRoutes() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch (_) { /* seed below */ }
  const fresh = structuredClone(DEFAULT_ROUTES);
  saveRoutes(fresh);
  return fresh;
}

export function addRoute(route) {
  const routes = loadRoutes();
  const record = {
    status: 200,
    ...route,
    id: route.id || crypto.randomUUID().slice(0, 8),
  };
  routes.push(record);
  saveRoutes(routes);
  return record;
}

export function deleteRoute(id) {
  const routes = loadRoutes();
  const next = routes.filter((r) => r.id !== id);
  if (next.length === routes.length) return false;
  saveRoutes(next);
  return true;
}

export function resetRoutes() {
  const fresh = structuredClone(DEFAULT_ROUTES);
  saveRoutes(fresh);
  clearRequestLog();
  return fresh;
}

function splitPath(p) {
  return p.replace(/^\/+|\/+$/g, "").split("/").filter(Boolean);
}

export function matchRoute(route, method, pathStr, query) {
  if ((route.method || "GET").toUpperCase() !== method.toUpperCase()) return null;
  const want = splitPath(route.path || "");
  const got = splitPath(pathStr);
  if (want.length !== got.length) return null;
  const params = {};
  for (let i = 0; i < want.length; i++) {
    const w = want[i];
    if (w.startsWith("{") && w.endsWith("}")) {
      params[w.slice(1, -1)] = decodeURIComponent(got[i]);
    } else if (w !== got[i]) {
      return null;
    }
  }
  for (const [key, expected] of Object.entries(route.query || {})) {
    const actual = query.get(key);
    if (String(actual) !== String(expected)) return null;
  }
  return params;
}

export function findRoute(routes, method, pathStr, query) {
  const candidates = [];
  for (const route of routes) {
    const params = matchRoute(route, method, pathStr, query);
    if (params) {
      const paramCount = splitPath(route.path).filter((s) => s.startsWith("{")).length;
      candidates.push({ route, params, paramCount });
    }
  }
  candidates.sort((a, b) => a.paramCount - b.paramCount);
  return candidates[0] || null;
}

export function interpolate(value, params) {
  if (typeof value === "string") {
    return value.replace(/\{param:([^}]+)\}/g, (_, name) =>
      params[name] !== undefined ? String(params[name]) : `{param:${name}}`
    );
  }
  if (Array.isArray(value)) return value.map((v) => interpolate(v, params));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, interpolate(v, params)]));
  }
  return value;
}

export function graphqlFieldOf(query) {
  if (!query) return null;
  const m = query.match(/\{\s*([A-Za-z_][A-Za-z0-9_]*)/);
  return m ? m[1] : null;
}
