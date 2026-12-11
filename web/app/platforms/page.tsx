import { redirect } from "next/navigation";
import { currentUser } from "../../lib/auth";
import { getPlatforms } from "../../lib/platforms";
import CursorFlow from "../cursor-flow";
import "../login/login.css";
import "./platforms.css";

export const dynamic = "force-dynamic";

export default async function PlatformsPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=%2Fplatforms");
  const platforms = await getPlatforms();

  return (
    <main className="platform-shell">
      <CursorFlow />
      <header className="platform-header">
        <a href="/dashboard" aria-label="NxGenVarsity account dashboard">NXGENVARSITY <span>×</span> PRERANA</a>
        <nav className="platform-header-nav" aria-label="Account navigation"><a href="/dashboard">My dashboard</a><form action="/auth/signout" method="post"><button type="submit">Sign out</button></form></nav>
      </header>
      <section className="platform-content" aria-labelledby="platform-title">
        <div className="platform-welcome-chip"><span>✦</span> YOUR LEARNING SPACE</div>
        <div className="platform-title-row"><div><h1 id="platform-title">Choose your next step.</h1><p className="platform-intro">Welcome{user.fullName ? `, ${user.fullName.split(" ")[0]}` : ""}. Pick a learning space and continue building practical skills.</p></div><span className="platform-title-mark" aria-hidden="true">↗</span></div>
        <div className="platform-grid">
          {platforms.map((platform) => (
            <a className="platform-card" href={`/go/${platform.id}`} key={platform.id}>
              <span className="platform-card-icon" aria-hidden="true">✦</span>
              <span className="platform-card-copy"><small>LEARNING SPACE</small><strong>{platform.name}</strong><span>{platform.description}</span><b>Open learning space <i aria-hidden="true">→</i></b></span>
              <span className="platform-card-arrow" aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
        <div className="platform-bottom-note"><span className="platform-status-dot" /> Signed in as <strong>{user.email}</strong><span className="platform-note-divider">·</span><span>Your learning record stays connected to your account.</span></div>
      </section>
    </main>
  );
}
