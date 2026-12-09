import { redirect } from "next/navigation";
import { currentUser } from "../../../lib/auth";
import { getPlatforms } from "../../../lib/platforms";
import { addPlatformLink } from "./actions";
import "../../login/login.css";
import "./admin-platforms.css";

export const dynamic = "force-dynamic";

export default async function ManagePlatformsPage({ searchParams }: { searchParams: Promise<{ added?: string; error?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/login?next=%2Fadmin%2Fplatforms");
  if (user.role !== "admin") redirect("/platforms");

  const [{ added, error }, platforms] = await Promise.all([searchParams, getPlatforms()]);

  return (
    <main className="auth-shell admin-platform-shell">
      <section className="admin-platform-panel">
        <p className="welcome-line">NXGENVARSITY × PRERANA</p>
        <h1 className="dashboard-title">Add a website</h1>
        <p className="card-subtitle">Enter a heading and HTTPS link. It will appear on the selection page right after you save.</p>

        {added && <p className="form-feedback success" role="status">Website added to the selection page.</p>}
        {error === "invalid" && <p className="form-feedback error" role="alert">Enter a heading and a valid HTTPS website link.</p>}
        {error === "save" && <p className="form-feedback error" role="alert">Could not save that website. Try again.</p>}

        <form action={addPlatformLink} className="admin-platform-form">
          <label className="field-label" htmlFor="name">Website heading
            <span className="input-wrap"><input id="name" name="name" type="text" maxLength={80} placeholder="Data Engineering & MLOps" required /></span>
          </label>
          <label className="field-label" htmlFor="href">Website link
            <span className="input-wrap"><input id="href" name="href" type="url" placeholder="https://example.com" required /></span>
          </label>
          <button className="primary-submit" type="submit">Add to selection page <span aria-hidden="true">→</span></button>
        </form>

        <section className="admin-platform-list" aria-labelledby="current-platforms">
          <h2 id="current-platforms">Current selection page links</h2>
          <ul>{platforms.map((platform) => <li key={platform.id}><span>{platform.name}</span><a href={platform.href}>{platform.href}</a></li>)}</ul>
        </section>
        <nav className="admin-platform-nav"><a href="/platforms">View selection page</a><a href="/dashboard">Back to account</a></nav>
      </section>
    </main>
  );
}
