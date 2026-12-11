import { redirect } from "next/navigation";
import { currentUser } from "../../lib/auth";
import { prisma } from "../../lib/prisma";
import CursorFlow from "../cursor-flow";
import "../login/login.css";
import "./activity.css";
import { setLeaderboardVisibility } from "./actions";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const [wallet, profile, leaders, activity, studio] = await Promise.all([
    prisma.coinWallet.findUnique({ where: { userId: user.id } }),
    prisma.profile.findUnique({ where: { id: user.id }, select: { showOnLeaderboard: true } }),
    prisma.coinWallet.findMany({ where: { user: { role: "learner", showOnLeaderboard: true } }, orderBy: [{ balance: "desc" }, { userId: "asc" }], take: 10, include: { user: { select: { id: true, fullName: true, email: true } } } }),
    prisma.learnerPlatformActivity.findMany({ where: { userId: user.id }, orderBy: { lastVisitedAt: "desc" } }).catch(() => []),
    prisma.learnerStudioProgress.findUnique({ where: { userId: user.id } }),
  ]);
  const leaderboardEntries = leaders.map((entry, index) => ({ user_id: entry.userId, display_name: entry.user.fullName || entry.user.email?.split("@")[0] || "Learner", coins: entry.balance, rank: index + 1 }));
  const studioState = studio?.progress as { done?: unknown[] } | undefined;
  const completedLessons = Array.isArray(studioState?.done) ? studioState.done.length : 0;
  const activityRows = activity.length || !studio ? activity : [{ platformId: "learning-studio", visits: 0, completedWork: completedLessons, lastVisitedAt: studio.updatedAt }];

  return (
    <main className="auth-shell account-dashboard-shell">
      <CursorFlow />
      <section className="account-dashboard-panel">
        <header className="account-dashboard-header">
          <div>
            <p className="account-eyebrow">NXGENVARSITY <span>×</span> PRERANA · LEARNING SPACE</p>
            <div className="account-name-row"><h1>Welcome{user.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}</h1>{user.role === "admin" && <span className="account-role-badge">ADMIN</span>}</div>
            <p>{user.email} <span>·</span> Your learning record, all in one place.</p>
          </div>
          <nav className="account-dashboard-actions" aria-label="Learning shortcuts">
            <a className="account-action-secondary" href="/platforms">Browse courses <span>↗</span></a>
            <a className="account-action-primary" href="/studio/">Continue learning <span>→</span></a>
          </nav>
        </header>
        {user.role === "admin" && <nav className="admin-quick-nav" aria-label="Admin tools"><span>ADMIN TOOLS</span><a href="/admin/platforms">Manage courses</a><a href="/admin/users">View students</a></nav>}

        <section className="account-stats" aria-label="Learning summary">
          <article className="account-stat account-stat-coins"><span className="account-stat-icon">✦</span><span className="account-stat-copy"><small>REWARD BALANCE</small><strong>{Number(wallet?.balance ?? 0).toLocaleString("en-IN")}</strong><em>coins earned</em></span></article>
          <article className="account-stat"><span className="account-stat-icon">◈</span><span className="account-stat-copy"><small>WEBSITES USED</small><strong>{activityRows.length}</strong><em>learning spaces visited</em></span></article>
          <article className="account-stat"><span className="account-stat-icon">✓</span><span className="account-stat-copy"><small>LESSONS COMPLETED</small><strong>{completedLessons}</strong><em>saved to your account</em></span></article>
        </section>

        <div className="account-dashboard-grid">
          <section className="account-card account-activity-card" aria-labelledby="activity-heading">
            <div className="account-section-heading"><div><p className="account-eyebrow">YOUR LEARNING RECORD</p><h2 id="activity-heading">Activity across websites</h2></div><span className="account-section-count">{activityRows.length} {activityRows.length === 1 ? "SITE" : "SITES"}</span></div>
            {activityRows.length ? <ol className="learner-activity-list">{activityRows.map((item) => <li key={item.platformId}><span className="activity-site-icon">{item.platformId === "learning-studio" ? "✦" : "↗"}</span><span className="activity-site-copy"><strong>{item.platformId === "learning-studio" ? "Learning Studio" : item.platformId}</strong><small>{item.completedWork} activities completed <i>·</i> {item.visits} visits</small></span><time dateTime={item.lastVisitedAt.toISOString()}>{item.visits ? `Opened ${item.lastVisitedAt.toLocaleDateString("en-IN")}` : "Progress synced"}</time></li>)}</ol> : <div className="account-empty-state"><span>✦</span><strong>Your learning journey starts here</strong><p>Choose a course to see your visits and completed work appear here.</p><a href="/platforms">Explore learning spaces <span>→</span></a></div>}
            {studio && <p className="learner-activity-note">Learning Studio progress is synced to your account.</p>}
          </section>

          <section className="account-card account-community-card" aria-labelledby="leaderboard-heading">
            <div className="account-section-heading"><div><p className="account-eyebrow">LEARN TOGETHER</p><h2 id="leaderboard-heading">Coin leaderboard</h2></div><span className="community-medal">✧</span></div>
            {user.role === "learner" ? <form action={setLeaderboardVisibility} className="leaderboard-optin"><span>{profile?.showOnLeaderboard ? "Your name is visible to signed-in learners." : "Your name stays private unless you opt in."}</span><input type="hidden" name="visible" value={profile?.showOnLeaderboard ? "false" : "true"} /><button type="submit">{profile?.showOnLeaderboard ? "Opt out" : "Join leaderboard"}</button></form> : <p className="leaderboard-optin admin-leaderboard-note">Showing learner accounts that chose to join. Admin accounts are not ranked.</p>}
            {leaderboardEntries.length ? <ol className="leaderboard-list">{leaderboardEntries.map((entry) => <li key={entry.user_id}><span className="leaderboard-rank">{String(entry.rank).padStart(2, "0")}</span><span className="leaderboard-name">{entry.display_name}{entry.user_id === user.id ? " (you)" : ""}</span><strong>{Number(entry.coins).toLocaleString("en-IN")} <small>coins</small></strong></li>)}</ol> : <p className="leaderboard-empty">The leaderboard will fill as learners opt in and earn coins.</p>}
            <a className="account-community-link" href="/platforms">Find your next course <span>→</span></a>
          </section>
        </div>

        <footer className="account-dashboard-footer"><a href="/platforms">Course selection</a><span>·</span><a href="/studio/">Learning Studio</a><form action="/auth/signout" method="post"><button type="submit">Sign out</button></form></footer>
      </section>
    </main>
  );
}
