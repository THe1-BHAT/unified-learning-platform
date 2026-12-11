import { notFound, redirect } from "next/navigation";
import { currentUser } from "../../../../lib/auth";
import { prisma } from "../../../../lib/prisma";
import CursorFlow from "../../../cursor-flow";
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
  const lessonCount = Array.isArray(studio?.done) ? studio.done.length : 0;
  const videoCount = Array.isArray(studio?.videosCompleted) ? studio.videosCompleted.length : 0;
  const completedCount = lessonCount + studioCompletions.length;
  return <main className="auth-shell admin-platform-shell"><CursorFlow /><section className="admin-platform-panel">
    <p className="admin-section-kicker">LEARNER RECORD · PRIVATE ADMIN VIEW</p><h1 className="dashboard-title">{learner.fullName || "Learner"}</h1><p className="card-subtitle">{learner.email || "No email on file"}</p>
    <nav className="admin-page-nav" aria-label="Admin navigation"><a href="/admin/users">← View students</a><a href="/platforms">Course selection <span>↗</span></a><a href="/admin/platforms">Manage courses <span>→</span></a></nav>
    <section className="admin-user-metrics" aria-label="Learner progress summary"><article className="admin-user-metric"><small>LESSONS COMPLETED</small><strong>{lessonCount}</strong><span>marked complete in Learning Studio</span></article><article className="admin-user-metric"><small>QUIZZES & VIDEOS</small><strong>{studioCompletions.length}</strong><span>{videoCount} videos recorded</span></article><article className="admin-user-metric"><small>WEBSITES USED</small><strong>{platformActivity.length}</strong><span>connected learning spaces</span></article></section>
    <section className="admin-platform-list admin-learner-sites"><h2>Websites used</h2>{platformActivity.length ? <ul>{platformActivity.map((item) => <li key={item.platformId}><span className="admin-site-icon">↗</span><span className="admin-site-copy"><strong>{item.platformId === "learning-studio" ? "Learning Studio" : item.platformId}</strong><small>{item.visits} {item.visits === 1 ? "visit" : "visits"} · {item.completedWork} activities completed</small></span><span>{item.completedWork} complete</span><time dateTime={item.lastVisitedAt.toISOString()}>Last opened {item.lastVisitedAt.toLocaleString("en-IN")}</time></li>)}</ul> : <p className="admin-platform-empty">No website visits recorded yet. Activity will appear here as the learner opens connected learning spaces.</p>}</section>
    <section className="admin-platform-list admin-learner-sites"><h2>Learning Studio progress</h2><ul><li><span className="admin-site-icon">✓</span><span className="admin-site-copy"><strong>Lessons marked complete</strong><small>Cybersecurity and Data Engineering &amp; MLOps</small></span><span>{lessonCount} lessons</span></li><li><span className="admin-site-icon">✦</span><span className="admin-site-copy"><strong>Video and quiz completions</strong><small>Recorded to this learner account</small></span><span>{studioCompletions.length} activities</span></li></ul></section>
    <nav className="admin-platform-nav"><a href="/admin/users">← Back to students</a><a href="/platforms">Course selection</a><a href="/dashboard">Account</a></nav>
  </section></main>;
}
