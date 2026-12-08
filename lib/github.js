// GitHub API helpers for OSS Pulse — public, unauthenticated access.
// Search totals come from the Search API's total_count; everything else
// from the REST user/repos/events endpoints.

const API = "https://api.github.com";

export const LANGUAGE_COLORS = {
  Python: "#3572A5",
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Kotlin: "#A97BFF",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Go: "#00ADD8",
  Rust: "#dea584",
  Java: "#b07219",
  "C++": "#f34b7d",
  C: "#555555",
  Dart: "#00B4AB",
  Swift: "#F05138",
};

export function languageColor(language) {
  return LANGUAGE_COLORS[language] || "#8b98a9";
}

async function fetchJson(path) {
  const res = await fetch(`${API}${path}`, {
    headers: { Accept: "application/vnd.github+json" },
    cache: "no-store",
  });
  if (res.status === 404) {
    const err = new Error("not_found");
    err.status = 404;
    throw err;
  }
  if (res.status === 403) {
    const err = new Error("rate_limited");
    err.status = 403;
    throw err;
  }
  if (!res.ok) {
    const err = new Error(`github_${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

async function searchCount(query) {
  const qs = new URLSearchParams({ q: query, per_page: "1" });
  const data = await fetchJson(`/search/issues?${qs.toString()}`);
  return typeof data.total_count === "number" ? data.total_count : 0;
}

export function timeAgo(iso) {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export function summarizeRepos(repos) {
  const stars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const forks = repos.reduce((sum, r) => sum + (r.forks_count || 0), 0);
  const openIssues = repos.reduce((sum, r) => sum + (r.open_issues_count || 0), 0);
  const languageCounts = {};
  for (const repo of repos) {
    const lang = repo.language || "Unknown";
    languageCounts[lang] = (languageCounts[lang] || 0) + 1;
  }
  const languages = Object.entries(languageCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
  const topRepos = [...repos]
    .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
    .slice(0, 8);
  return { stars, forks, openIssues, languages, topRepos };
}

export async function fetchDashboard(username) {
  const profile = await fetchJson(`/users/${encodeURIComponent(username)}`);
  // Page through all repos (per_page maxes at 100) so totals stay correct
  // even for accounts with more than 100 public repositories.
  let repos = [];
  for (let page = 1; page <= 5; page++) {
    const batch = await fetchJson(
      `/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated&page=${page}`
    );
    if (!Array.isArray(batch) || batch.length === 0) break;
    repos = repos.concat(batch);
    if (batch.length < 100) break;
  }

  const [prsTotal, prsOpen, prsMerged, issuesTotal] = await Promise.all([
    searchCount(`author:${username} type:pr`),
    searchCount(`author:${username} type:pr state:open`),
    searchCount(`author:${username} type:pr is:merged`),
    searchCount(`author:${username} type:issue`),
  ]);

  let events = [];
  try {
    events = await fetchJson(`/users/${encodeURIComponent(username)}/events/public?per_page=30`);
  } catch (_) {
    events = [];
  }

  return {
    profile,
    repos,
    summary: summarizeRepos(Array.isArray(repos) ? repos : []),
    stats: {
      prsTotal,
      prsOpen,
      prsMerged,
      issuesTotal,
    },
    events: Array.isArray(events) ? events : [],
  };
}

export function eventLabel(event) {
  switch (event.type) {
    case "PushEvent":
      return "pushed to";
    case "PullRequestEvent":
      return event.payload?.action === "closed" ? "closed a PR in" : "opened a PR in";
    case "PullRequestReviewEvent":
      return "reviewed a PR in";
    case "IssuesEvent":
      return event.payload?.action === "opened" ? "opened an issue in" : "updated an issue in";
    case "CreateEvent":
      return "created a repository";
    case "ForkEvent":
      return "forked";
    case "WatchEvent":
      return "starred";
    case "ReleaseEvent":
      return "released in";
    default:
      return "contributed to";
  }
}
