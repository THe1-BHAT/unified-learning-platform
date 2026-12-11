import { redirect } from "next/navigation";
import { currentUser } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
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
  return <main className="auth-shell admin-platform-shell"><section className="admin-platform-panel"><p className="welcome-line">NXGENVARSITY × PRERANA</p><h1 className="dashboard-title">Learner activity</h1><p className="card-subtitle">Open a learner record to see the websites they used and work completed.</p><section className="admin-platform-list"><h2>{users.length} learners</h2><ul>{users.map((learner) => { const summary = activityByUser.get(learner.id) ?? { sites: 0, completed: 0 }; return <li key={learner.id}><span className="admin-course-name">{learner.fullName || learner.email || "Learner"}</span><span>{learner.email}</span><span>{summary.sites} sites · {summary.completed} completed</span><a href={`/admin/users/${learner.id}`}>View activity →</a></li>; })}</ul></section><nav className="admin-platform-nav"><a href="/dashboard">Back to account</a><a href="/admin/platforms">Manage platforms</a></nav></section></main>;
}
