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
  const users = await prisma.profile.findMany({ where: { role: "learner" }, orderBy: [{ fullName: "asc" }, { email: "asc" }], select: { id: true, fullName: true, email: true, platformActivity: { select: { visits: true, completedWork: true, platformId: true, lastVisitedAt: true } } } });
  return <main className="auth-shell admin-platform-shell"><section className="admin-platform-panel"><p className="welcome-line">NXGENVARSITY × PRERANA</p><h1 className="dashboard-title">Learner activity</h1><p className="card-subtitle">Open a learner record to see the websites they used and work completed.</p><section className="admin-platform-list"><h2>{users.length} learners</h2><ul>{users.map((learner) => <li key={learner.id}><span className="admin-course-name">{learner.fullName || learner.email || "Learner"}</span><span>{learner.email}</span><span>{learner.platformActivity.length} sites · {learner.platformActivity.reduce((sum, item) => sum + item.completedWork, 0)} completed</span><a href={`/admin/users/${learner.id}`}>View activity →</a></li>)}</ul></section><nav className="admin-platform-nav"><a href="/dashboard">Back to account</a><a href="/admin/platforms">Manage platforms</a></nav></section></main>;
}
