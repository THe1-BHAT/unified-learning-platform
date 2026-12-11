import { redirect } from "next/navigation";
import { currentUser } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import CursorFlow from "../../cursor-flow";
import "../../login/login.css";
import "../platforms/admin-platforms.css";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const admin = await currentUser();
  if (!admin) redirect("/login?next=%2Fadmin%2Fusers");
  if (admin.role !== "admin") redirect("/dashboard");
  const users = await prisma.profile.findMany({ where: { role: "learner" }, orderBy: [{ fullName: "asc" }, { email: "asc" }], select: { id: true, fullName: true, email: true } });
  const activity = await prisma.learnerPlatformActivity.findMany({ where: { userId: { in: users.map((learner) => learner.id) } }, select: { userId: true, completedWork: true } }).catch(() => []);
  const activityByUser = new Map<string, { sites: number; completed: number }>();
  for (const row of activity) {
    const current = activityByUser.get(row.userId) ?? { sites: 0, completed: 0 };
    current.sites += 1;
    current.completed += row.completedWork;
    activityByUser.set(row.userId, current);
  }
  const completedCount = activity.reduce((sum, row) => sum + row.completedWork, 0);
  const activeLearners = activityByUser.size;

  return <main className="auth-shell admin-platform-shell"><CursorFlow /><section className="admin-platform-panel">
    <p className="admin-section-kicker">NXGENVARSITY <span>×</span> PRERANA · ADMIN CONSOLE</p>
    <h1 className="dashboard-title">Learner activity</h1>
    <p className="card-subtitle">A clear view of each learner’s websites, visits, and completed work.</p>
    <nav className="admin-page-nav" aria-label="Admin navigation"><a href="/platforms">Course selection <span>↗</span></a><a href="/admin/platforms">Manage courses <span>→</span></a><a href="/dashboard">Account <span>⌂</span></a></nav>
    <section className="admin-user-metrics" aria-label="Learner summary"><article className="admin-user-metric"><small>REGISTERED LEARNERS</small><strong>{users.length}</strong><span>learner accounts</span></article><article className="admin-user-metric"><small>ACTIVE LEARNERS</small><strong>{activeLearners}</strong><span>with recorded site activity</span></article><article className="admin-user-metric"><small>COMPLETED WORK</small><strong>{completedCount}</strong><span>activities completed</span></article></section>
    <section className="admin-platform-list admin-user-list" aria-labelledby="learners-heading"><h2 id="learners-heading">Learners <span>({users.length})</span></h2>
      {users.length ? <ul>{users.map((learner) => { const summary = activityByUser.get(learner.id) ?? { sites: 0, completed: 0 }; return <li key={learner.id}><span className="admin-course-name"><span className="admin-user-avatar">{Array.from(learner.fullName || learner.email || "L")[0]?.toUpperCase()}</span><span>{learner.fullName || "Learner"}<small>{learner.email}</small></span></span><span>{summary.sites} {summary.sites === 1 ? "site" : "sites"} used</span><span>{summary.completed} completed</span><a href={`/admin/users/${learner.id}`}>Open learner record <span>→</span></a></li>; })}</ul> : <p className="admin-platform-empty">No learner accounts yet. New learners will appear here after they sign in.</p>}
    </section>
    <nav className="admin-platform-nav"><a href="/platforms">← Course selection</a><a href="/admin/platforms">Manage courses →</a><a href="/dashboard">Account</a></nav>
  </section></main>;
}
