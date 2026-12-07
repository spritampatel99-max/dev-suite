import { NextResponse } from "next/server";
import {
  addRoute,
  clearRequestLog,
  deleteRoute,
  findRoute,
  getRequestLog,
  graphqlFieldOf,
  interpolate,
  loadRoutes,
  logRequest,
  resetRoutes,
} from "../../../lib/mockStore";

export const dynamic = "force-dynamic";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function jsonResponse(status, obj) {
  return NextResponse.json(obj, { status });
}

async function handle(request, method) {
  const started = Date.now();
  const { segments } = { segments: request.nextUrl.pathname.split("/").filter(Boolean) };
  const fullPath = "/" + segments.join("/");
  const query = request.nextUrl.searchParams;

  // Tracker API lives on static routes and wins over this catch-all;
  // guard anyway so a miss never falls through to the mock engine.
  if (fullPath.startsWith("/api/tracker")) {
    return jsonResponse(404, { error: "Not found", path: fullPath });
  }

  const rawText = method === "GET" || method === "HEAD" ? "" : await request.text();
  let bodyJson = null;
  if (rawText) {
    try { bodyJson = JSON.parse(rawText); } catch (_) { bodyJson = null; }
  }

  // ---- Admin API: /api/__admin/... ----
  if (fullPath.startsWith("/api/__admin")) {
    const sub = fullPath.slice("/api/__admin".length); // "", "/routes", "/routes/:id", "/requests", "/reset"
    if (sub === "/routes" && method === "GET") {
      return jsonResponse(200, { routes: loadRoutes() });
    }
    if (sub === "/routes" && method === "POST") {
      if (!bodyJson || typeof bodyJson !== "object" || !bodyJson.path) {
        return jsonResponse(400, { error: "route needs at least method and path" });
      }
      const route = addRoute(bodyJson);
      logRequest({ method, path: fullPath, status: 201, duration_ms: Date.now() - started, params: {} });
      return jsonResponse(201, { route });
    }
    if (sub.startsWith("/routes/") && method === "DELETE") {
      const id = decodeURIComponent(sub.slice("/routes/".length));
      if (!deleteRoute(id)) return jsonResponse(404, { error: `route ${id} not found` });
      logRequest({ method, path: fullPath, status: 200, duration_ms: Date.now() - started, params: {} });
      return jsonResponse(200, { deleted: id });
    }
    if (sub === "/reset" && method === "POST") {
      return jsonResponse(200, { routes: resetRoutes() });
    }
    if (sub === "/requests" && method === "GET") {
      return jsonResponse(200, { requests: getRequestLog() });
    }
    if (sub === "/requests" && method === "DELETE") {
      clearRequestLog();
      return jsonResponse(200, { cleared: true });
    }
    return jsonResponse(404, { error: `unknown admin endpoint ${method} ${fullPath}` });
  }

  // ---- GraphQL field dispatch: POST /api/graphql (rewritten from /graphql) ----
  if (fullPath === "/api/graphql" || fullPath === "/graphql") {
    if (method !== "POST") {
      return jsonResponse(200, { service: "dev-suite mock GraphQL", hint: "POST a {query} body, e.g. { hello } or { __schema }" });
    }
    const queryText = bodyJson?.query || "";
    const field = graphqlFieldOf(queryText);
    const routes = loadRoutes();

    if (field === "__schema") {
      const fields = routes.filter((r) => r.graphql_field).map((r) => r.graphql_field);
      logRequest({ method, path: fullPath, status: 200, duration_ms: Date.now() - started, params: {} });
      return jsonResponse(200, {
        data: {
          __schema: {
            queryType: { name: "Query" },
            types: [{
              kind: "OBJECT", name: "Query",
              fields: fields.map((name) => ({ name, type: { kind: "SCALAR", name: "String" } })),
            }],
          },
        },
      });
    }

    const route = routes.find((r) => r.graphql_field && r.graphql_field === field);
    if (route) {
      const delay = Math.min(Number(route.delay_ms || 0), 5000);
      if (delay) await sleep(delay);
      const payload = route.json ?? {};
      const value = payload && typeof payload === "object" && field in payload ? payload[field] : payload;
      const status = Number(route.status || 200);
      logRequest({ method, path: fullPath, status, duration_ms: Date.now() - started, params: {} });
      return jsonResponse(status, { data: { [field]: value } });
    }

    logRequest({ method, path: fullPath, status: 200, duration_ms: Date.now() - started, params: {} });
    return jsonResponse(200, {
      data: field ? { [field]: null } : null,
      errors: [{ message: `No mock GraphQL field '${field}'. Add a route with graphql_field='${field}' via the mock admin UI.` }],
    });
  }

  // ---- Mock REST routing ----
  // The catch-all is mounted at /api/*, so the mock "path" excludes nothing:
  // routes are stored with their original /api/... paths and matched as-is.
  const matchPath = fullPath;
  const found = findRoute(loadRoutes(), method, matchPath, query);
  if (!found) {
    logRequest({ method, path: matchPath, status: 404, duration_ms: Date.now() - started, params: {} });
    return jsonResponse(404, {
      error: "No mock route matched",
      method,
      path: matchPath,
      hint: "Add one in the mock admin UI at /mock.",
    });
  }

  const { route, params } = found;
  const delay = Math.min(Number(route.delay_ms || 0), 5000);
  if (delay) await sleep(delay);
  const status = Number(route.status || 200);
  logRequest({ method, path: matchPath, status, duration_ms: Date.now() - started, params });

  if (route.echo_body) {
    return new Response(rawText || "{}", {
      status,
      headers: { "Content-Type": "application/json", ...(route.headers || {}) },
    });
  }
  if ("json" in route) {
    return jsonResponse(status, interpolate(route.json, params));
  }
  const text = interpolate(String(route.text ?? ""), params);
  return new Response(text, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8", ...(route.headers || {}) },
  });
}

export async function GET(request) { return handle(request, "GET"); }
export async function POST(request) { return handle(request, "POST"); }
export async function PUT(request) { return handle(request, "PUT"); }
export async function PATCH(request) { return handle(request, "PATCH"); }
export async function DELETE(request) { return handle(request, "DELETE"); }
export async function HEAD(request) { return handle(request, "HEAD"); }
export async function OPTIONS() { return new Response(null, { status: 204 }); }
