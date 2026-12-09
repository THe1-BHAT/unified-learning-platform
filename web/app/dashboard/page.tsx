import { redirect } from "next/navigation";
import { currentUser } from "../../lib/auth";
import { prisma } from "../../lib/prisma";
import "../login/login.css";
import { setLeaderboardVisibility } from "./actions";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await currentUser();
  if (!user) redirect("/login");
  const [wallet, profile, leaders] = await Promise.all([
    prisma.coinWallet.findUnique({ where: { userId: user.id } }),
    prisma.profile.findUnique({ where: { id: user.id }, select: { showOnLeaderboard: true } }),
    prisma.coinWallet.findMany({ where: { user: { showOnLeaderboard: true } }, orderBy: [{ balance: "desc" }, { userId: "asc" }], take: 10, include: { user: { select: { id: true, fullName: true, email: true } } } }),
  ]);
  const leaderboardEntries = leaders.map((entry, index) => ({ user_id: entry.userId, display_name: entry.user.fullName || entry.user.email?.split("@")[0] || "Learner", coins: entry.balance, rank: index + 1 }));

  return (
    <main className="auth-shell">
      <section className="form-panel">
        <div className="auth-card">
          <p className="welcome-line">NXGENVARSITY × PRERANA</p>
          <h1 className="dashboard-title">Welcome{user.fullName ? `, ${user.fullName}` : ""}.</h1>
          <p className="card-subtitle">You’re signed in as {user.email}. Your Cybersecurity and Data Engineering &amp; MLOps learning studio is ready.</p>
          <a className="platform-dashboard-link" href="/platforms">Choose another platform</a>
          {user.role === "admin" && <a className="platform-dashboard-link" href="/admin/platforms">Manage platform links</a>}
          <a className="primary-submit" href="/studio/">Open the learning studio <span aria-hidden="true">→</span></a>
          <div className="wallet-summary">
            <span className="wallet-coin" aria-hidden="true">✦</span>
            <div>
              <strong>{Number(wallet?.balance ?? 0).toLocaleString("en-IN")} coins</strong>
              <span>Earn 10 coins for each completed module and 20 for each completed quiz.</span>
            </div>
          </div>
          <section className="leaderboard-panel" aria-labelledby="leaderboard-heading">
            <div className="leaderboard-heading-row"><div><p className="welcome-line">Learning community</p><h2 id="leaderboard-heading">Coin leaderboard</h2></div><span className="leaderboard-badge">TOP 10</span></div>
            <form action={setLeaderboardVisibility} className="leaderboard-optin">
              <span>{profile?.showOnLeaderboard ? "Your name is visible to signed-in learners." : "Your name stays private unless you opt in."}</span>
              <input type="hidden" name="visible" value={profile?.showOnLeaderboard ? "false" : "true"} />
              <button type="submit">{profile?.showOnLeaderboard ? "Opt out" : "Join leaderboard"}</button>
            </form>
            {leaderboardEntries.length ? <ol className="leaderboard-list">{leaderboardEntries.map((entry) => <li key={entry.user_id}><span className="leaderboard-rank">{entry.rank}</span><span className="leaderboard-name">{entry.display_name}{entry.user_id === user.id ? " (you)" : ""}</span><strong>{Number(entry.coins).toLocaleString("en-IN")} <small>coins</small></strong></li>)}</ol> : <p className="leaderboard-empty">The leaderboard will fill as learners opt in and earn coins.</p>}
          </section>
          <form action="/auth/signout" method="post"><button className="primary-submit" type="submit">Sign out</button></form>
        </div>
      </section>
    </main>
  );
}
