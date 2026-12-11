import { redirect } from "next/navigation";
import { currentUser } from "../../../lib/auth";
import { getPlatforms } from "../../../lib/platforms";
import { addPlatformLink } from "./actions";
import RemovePlatformButton from "./remove-platform-button";
import CursorFlow from "../../cursor-flow";
import "../../login/login.css";
import "./admin-platforms.css";

export const dynamic = "force-dynamic";

export default async function ManagePlatformsPage({ searchParams }: { searchParams: Promise<{ added?: string; removed?: string; error?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/login?next=%2Fadmin%2Fplatforms");
  if (user.role !== "admin") redirect("/platforms");

  const [{ added, removed, error }, platforms] = await Promise.all([searchParams, getPlatforms()]);

  return (
    <main className="auth-shell admin-platform-shell">
      <CursorFlow />
      <section className="admin-platform-panel">
        <p className="welcome-line">NXGENVARSITY × PRERANA</p>
        <h1 className="dashboard-title">Manage learning spaces</h1>
        <nav className="admin-page-nav" aria-label="Admin navigation"><a href="/platforms">Course selection <span>↗</span></a><a href="/admin/users">View students <span>→</span></a><a href="/dashboard">Account <span>⌂</span></a></nav>
        <p className="card-subtitle">Add a course heading and HTTPS link. It will appear on the selection page right after you save.</p>

        {added && <p className="form-feedback success" role="status">Course added to the selection page.</p>}
        {removed && <p className="form-feedback success" role="status">Course removed from the selection page.</p>}
        {error === "invalid" && <p className="form-feedback error" role="alert">Enter a heading and a valid HTTPS course link.</p>}
        {error === "save" && <p className="form-feedback error" role="alert">Could not save that course. Try again.</p>}
        {error === "delete" && <p className="form-feedback error" role="alert">Could not remove that course. Refresh and try again.</p>}

        <form action={addPlatformLink} className="admin-platform-form">
          <label className="field-label" htmlFor="name">Course heading
            <span className="input-wrap"><input id="name" name="name" type="text" maxLength={80} placeholder="Data Engineering & MLOps" required /></span>
          </label>
          <label className="field-label" htmlFor="href">Course website link
            <span className="input-wrap"><input id="href" name="href" type="url" placeholder="https://example.com" required /></span>
          </label>
          <button className="primary-submit" type="submit">Add to selection page <span aria-hidden="true">→</span></button>
        </form>

        <section className="admin-platform-list" aria-labelledby="current-platforms">
          <h2 id="current-platforms">Courses on the selection page</h2>
          <ul>{platforms.map((platform) => <li key={platform.id}>
            <span className="admin-course-name">{platform.name}{platform.id === "learning-studio" && <small>Built in</small>}</span>
            <a href={platform.href}>{platform.href}</a>
            {platform.id !== "learning-studio" && <RemovePlatformButton id={platform.id} name={platform.name} />}
          </li>)}</ul>
        </section>
        <nav className="admin-platform-nav"><a href="/platforms">← Course selection</a><a href="/admin/users">View students →</a><a href="/dashboard">Account</a></nav>
      </section>
    </main>
  );
}
