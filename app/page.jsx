import Link from "next/link";

const MODULES = [
  {
    href: "/tracker",
    icon: "🎯",
    eyebrow: "Module 01 · Productivity",
    title: "Internship Tracker",
    desc: "Track applications, interviews, deadlines and follow-ups — with guarded pipeline statuses and overdue alerts. Dogfood it while job hunting.",
    tags: ["Next.js", "API Routes", "JSON Store"],
  },
  {
    href: "/oss-pulse",
    icon: "📊",
    eyebrow: "Module 02 · GitHub API",
    title: "OSS Pulse",
    desc: "Open-source contribution dashboard — PRs authored/merged/open, issues, stars earned, languages and recent activity for any GitHub username.",
    tags: ["Next.js", "GitHub API"],
  },
  {
    href: "/mock",
    icon: "🧪",
    eyebrow: "Module 03 · Dev Tool",
    title: "Mock API Server",
    desc: "Zero-config mock REST/GraphQL endpoints with an admin UI — path params, delays, echo routes and a request log. Mock endpoints live under /api/*.",
    tags: ["REST", "GraphQL", "Admin UI"],
  },
];

export default function Home() {
  return (
    <main className="wrap">
      <header className="top">
        <div>
          <div className="eyebrow">Pritam Patel · One app, three tools</div>
          <h1>🚀 <span className="pro-gradient-text">Dev Suite</span></h1>
          <p className="sub">
            Everything on one localhost: track your internship hunt, pulse any GitHub profile,
            and mock APIs for frontend work — no extra servers to start.
          </p>
        </div>
      </header>

      <section className="hub-grid">
        {MODULES.map((m) => (
          <Link key={m.href} href={m.href} className="module-card panel">
            <div className="m-icon">{m.icon}</div>
            <div className="m-eyebrow">{m.eyebrow}</div>
            <h2>{m.title}</h2>
            <p>{m.desc}</p>
            <div className="m-tags">
              {m.tags.map((t) => (
                <span className="m-tag" key={t}>{t}</span>
              ))}
            </div>
            <div className="m-link">Open {m.title} →</div>
          </Link>
        ))}
      </section>

      <p className="footer">
        Dev Suite · Next.js · Tracker data in data/tracker.json · Mock routes in data/mocks.json
        <br />
        Mock endpoints: /api/health · /api/users/42 · POST /api/echo · POST /graphql
      </p>
    </main>
  );
}
