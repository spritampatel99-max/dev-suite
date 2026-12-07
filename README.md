# Dev Suite

One Next.js application, three tools — **one localhost**:

| Module | Route | What it does |
|---|---|---|
| 🎯 **Internship Tracker** | `/tracker` | Track applications, interviews, deadlines & follow-ups with guarded pipeline statuses and overdue alerts. Dogfood it while job hunting. |
| 📊 **OSS Pulse** | `/oss-pulse` | GitHub contribution dashboard — PRs authored/merged/open, issues, stars, languages & recent activity for any username. |
| 🧪 **Mock API Server** | `/mock` | Zero-config mock REST/GraphQL endpoints with admin UI — path params, delays, echo routes, request log, GraphQL field dispatch. |

This repo **replaces** the three standalone repos (`internship-tracker`, `oss-pulse`, `mock-api-server`), which have been merged into this single app so everything runs from one port.

## Quick start

```bash
git clone https://github.com/spritampatel99-max/dev-suite.git
cd dev-suite
npm install
npm run dev        # http://localhost:3000
# or: npm run build && npm start
```

Open http://localhost:3000 — pick a module from the hub.

## How it fits together

- **One Next.js server** serves all three UIs (`app/page.jsx` hub → `/tracker`, `/oss-pulse`, `/mock`) in the portfolio design language (Syne/JetBrains Mono, prismatic gradients, glass bento cards).
- **Tracker API** — Next API routes (`app/api/tracker/applications…`) backed by a JSON file store (`data/tracker.json`, seeded with demo applications on first run). Same behaviour as the original Django version: validated status transitions (`saved → applied → … → offer`), applied-date stamping, stats + overdue follow-ups at `GET /api/applications/stats/`.
- **OSS Pulse** — client-side GitHub API (`lib/github.js`): profile, repos, Search-API PR/issue totals, language breakdown, recent events. No key needed.
- **Mock engine** — catch-all API route (`app/api/[...path]`) implementing the mock server: route store in `data/mocks.json`, `{param:name}` interpolation, `echo_body`, delays, request log, admin API at `/api/__admin/*`, and GraphQL field dispatch at `POST /api/graphql` (also rewritten from `/graphql`).

Try the seeded mock endpoints:

```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/users/42
curl -X POST http://localhost:3000/api/echo -H 'Content-Type: application/json' -d '{"hello":"world"}'
curl -X POST http://localhost:3000/graphql   -H 'Content-Type: application/json' -d '{"query":"{ hello }"}'
```

## Data files

| File | Contents | Created |
|---|---|---|
| `data/tracker.json` | Tracker applications (+ demo seed) | First request |
| `data/mocks.json` | Mock routes (health, users, echo, GraphQL hello) | First request |

Both are git-ignored runtime state — delete them to reseed.

## Notes

- Single-user/local-first by design: no auth, JSON file storage. For multi-user deployment, swap the two stores for a real database.
- Frontend design system matches [pritam-patel-portfolio.vercel.app](https://pritam-patel-portfolio.vercel.app).

## License

MIT — see [LICENSE](LICENSE).
