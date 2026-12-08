"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchDashboard,
  languageColor,
  timeAgo,
  eventLabel,
} from "../../lib/github";

const DEFAULT_USERNAME = "spritampatel99-max";

export default function Home() {
  const [input, setInput] = useState(DEFAULT_USERNAME);
  const [username, setUsername] = useState(DEFAULT_USERNAME);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const load = useCallback(async (name) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchDashboard(name.trim());
      setData(result);
      setLastUpdated(new Date());
    } catch (err) {
      setData(null);
      if (err.message === "not_found") {
        setError(`GitHub user “${name}” was not found. Check the spelling and try again.`);
      } else if (err.message === "rate_limited") {
        setError(
          "GitHub API rate limit reached for this IP (unauthenticated requests are capped). Wait a minute and try again."
        );
      } else {
        setError("Something went wrong while talking to the GitHub API. Please retry.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(DEFAULT_USERNAME);
  }, [load]);

  function onSubmit(e) {
    e.preventDefault();
    const name = input.trim();
    if (!name) return;
    setUsername(name);
    load(name);
  }

  const profile = data?.profile;
  const stats = data?.stats;
  const summary = data?.summary;
  const maxLang = summary?.languages?.[0]?.count || 1;

  return (
    <main className="wrap">
      <div className="topbar">
        <div className="brand">
          <span className="pulse-dot" aria-hidden="true" />
          <div>
            <h1><span className="pro-gradient-text">OSS Pulse</span></h1>
            <p>Your open-source pulse — PRs, issues, stars &amp; activity</p>
          </div>
        </div>
        <form className="searchbar" onSubmit={onSubmit}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="GitHub username"
            aria-label="GitHub username"
            autoComplete="off"
          />
          <button type="submit" disabled={loading}>
            {loading ? "Loading…" : "Pulse"}
          </button>
        </form>
      </div>

      {loading && <p className="loading">Fetching GitHub activity for @{username}…</p>}

      {!loading && error && (
        <div className={`error${error.includes("rate limit") ? " rate" : ""}`} role="alert">
          {error}
        </div>
      )}

      {!loading && !error && data && profile && (
        <>
          <section className="profile">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="avatar" src={profile.avatar_url} alt={`${profile.login} avatar`} />
            <div>
              <div className="name">{profile.name || profile.login}</div>
              <div className="login">
                <a href={profile.html_url} target="_blank" rel="noreferrer">
                  @{profile.login}
                </a>
                {profile.company ? <> · {profile.company}</> : null}
                {profile.location ? <> · {profile.location}</> : null}
              </div>
              {profile.bio ? <p className="bio">{profile.bio}</p> : null}
              <div className="meta">
                <span>
                  <b>{profile.followers}</b> followers
                </span>
                <span>
                  <b>{profile.following}</b> following
                </span>
                <span>
                  Joined <b>{timeAgo(profile.created_at)}</b>
                </span>
                {profile.blog ? (
                  <span>
                    <a href={profile.blog.startsWith("http") ? profile.blog : `https://${profile.blog}`} target="_blank" rel="noreferrer">
                      Website
                    </a>
                  </span>
                ) : null}
              </div>
            </div>
          </section>

          <section className="stats">
            <div className="stat">
              <div className="value">{profile.public_repos}</div>
              <div className="label">Public repos</div>
            </div>
            <div className="stat gold">
              <div className="value">★ {summary.stars}</div>
              <div className="label">Stars earned</div>
            </div>
            <div className="stat">
              <div className="value">{summary.forks}</div>
              <div className="label">Forks</div>
            </div>
            <div className="stat blue">
              <div className="value">{stats.prsTotal}</div>
              <div className="label">PRs authored</div>
            </div>
            <div className="stat green">
              <div className="value">{stats.prsMerged}</div>
              <div className="label">PRs merged</div>
            </div>
            <div className="stat">
              <div className="value">{stats.prsOpen}</div>
              <div className="label">PRs open</div>
            </div>
            <div className="stat">
              <div className="value">{stats.issuesTotal}</div>
              <div className="label">Issues authored</div>
            </div>
            <div className="stat">
              <div className="value">{summary.openIssues}</div>
              <div className="label">Open issues &amp; PRs</div>
            </div>
          </section>

          <p style={{ marginTop: 18, color: "var(--text-muted)", fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <span>
              ● Live from the GitHub API{lastUpdated ? ` · Updated ${lastUpdated.toLocaleTimeString()}` : ""}
            </span>
            <button type="button" className="ghost" onClick={() => load(username)} disabled={loading}>
              ↻ Refresh
            </button>
          </p>

          <div className="grid2">
            <section className="panel">
              <h2>Top repositories by stars</h2>
              {summary.topRepos.map((repo) => (
                <article className="repo" key={repo.id}>
                  <a className="rname" href={repo.html_url} target="_blank" rel="noreferrer">
                    {repo.name}
                  </a>
                  {repo.description ? <p className="rdesc">{repo.description}</p> : null}
                  <div className="rmeta">
                    {repo.language ? (
                      <span>
                        <span className="dot" style={{ background: languageColor(repo.language) }} />
                        {repo.language}
                      </span>
                    ) : null}
                    <span>★ {repo.stargazers_count}</span>
                    <span>⑂ {repo.forks_count}</span>
                    <span>Updated {timeAgo(repo.pushed_at)}</span>
                    {repo.license?.spdx_id ? <span>{repo.license.spdx_id}</span> : null}
                  </div>
                  {repo.topics?.length ? (
                    <div className="topics">
                      {repo.topics.slice(0, 5).map((t) => (
                        <span className="topic" key={t}>
                          {t}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </article>
              ))}
              {summary.topRepos.length === 0 && <p className="rdesc">No public repositories yet.</p>}
            </section>

            <div>
              <section className="panel">
                <h2>Languages (by repo count)</h2>
                {summary.languages.map((lang) => (
                  <div className="lang-row" key={lang.name}>
                    <span className="dot" style={{ background: languageColor(lang.name) }} />
                    <span style={{ minWidth: 92 }}>{lang.name}</span>
                    <span className="bar">
                      <i style={{ width: `${Math.round((lang.count / maxLang) * 100)}%`, background: languageColor(lang.name) }} />
                    </span>
                    <span className="count">{lang.count}</span>
                  </div>
                ))}
                {summary.languages.length === 0 && <p className="rdesc">No language data yet.</p>}
              </section>

              <section className="panel" style={{ marginTop: 20 }}>
                <h2>Recent public activity</h2>
                {data.events.length ? (
                  <ul className="activity">
                    {data.events.slice(0, 12).map((event) => (
                      <li key={event.id}>
                        {eventLabel(event)}{" "}
                        <a href={`https://github.com/${event.repo.name}`} target="_blank" rel="noreferrer">
                          {event.repo.name}
                        </a>
                        <span className="when">{timeAgo(event.created_at)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rdesc">No recent public events.</p>
                )}
              </section>
            </div>
          </div>
        </>
      )}

      <p className="footer">
        Built from the public GitHub API — try any username above.
        PR/issue totals come from GitHub Search; unauthenticated API limits apply.
        <br />
        OSS Pulse · MIT · Works well with your{" "}
        <a href="https://github.com/spritampatel99-max" target="_blank" rel="noreferrer">
          contribution habits
        </a>
        .
      </p>
    </main>
  );
}
