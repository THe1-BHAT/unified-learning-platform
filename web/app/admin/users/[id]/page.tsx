import { notFound, redirect } from "next/navigation";
import { currentUser } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import "../../../login/login.css";
import "../../platforms/admin-platforms.css";

export const dynamic = "force-dynamic";

export default async function AdminUserActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await currentUser();
  if (!admin) redirect("/login?next=%2Fadmin%2Fusers");
  if (admin.role !== "admin") redirect("/dashboard");
  const { id } = await params;
  const learner = await prisma.profile.findUnique({ where: { id } });
  if (!learner || learner.role !== "learner") notFound();
  const [platformActivity, studioProgress, studioCompletions] = await Promise.all([
    prisma.learnerPlatformActivity.findMany({ where: { userId: id }, orderBy: { lastVisitedAt: "desc" } }).catch(() => []),
    prisma.learnerStudioProgress.findUnique({ where: { userId: id } }),
    prisma.learnerStudioCompletion.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" } }),
  ]);
  const studio = studioProgress?.progress as { done?: unknown[]; videosCompleted?: unknown[] } | undefined;
  return <main className="auth-shell admin-platform-shell"><section className="admin-platform-panel"><p className="welcome-line">LEARNER PROGRESS</p><h1 className="dashboard-title">{learner.fullName || "Learner"}</h1><p className="card-subtitle">{learner.email}</p><section className="admin-platform-list"><h2>Websites used</h2>{platformActivity.length ? <ul>{platformActivity.map((item) => <li key={item.platformId}><span className="admin-course-name">{item.platformId === "learning-studio" ? "Learning Studio" : item.platformId}</span><span>{item.visits} visits</span><span>{item.completedWork} activities completed</span><time dateTime={item.lastVisitedAt.toISOString()}>Last opened {item.lastVisitedAt.toLocaleString("en-IN")}</time></li>)}</ul> : <p className="leaderboard-empty">No website visits recorded yet.</p>}</section><section className="admin-platform-list"><h2>Learning Studio work</h2><ul><li><span className="admin-course-name">Lessons marked complete</span><strong>{Array.isArray(studio?.done) ? studio.done.length : 0}</strong></li><li><span className="admin-course-name">Video and quiz completions</span><strong>{studioCompletions.length}</strong></li><li><span className="admin-course-name">Videos completed locally</span><strong>{Array.isArray(studio?.videosCompleted) ? studio.videosCompleted.length : 0}</strong></li></ul></section><nav className="admin-platform-nav"><a href="/admin/users">All learners</a><a href="/dashboard">Back to account</a></nav></section></main>;
}
