import { redirect } from "next/navigation";
import { currentUser } from "../../lib/auth";
import { getPlatforms } from "../../lib/platforms";
import "../login/login.css";
import "./platforms.css";

export const dynamic = "force-dynamic";

export default async function PlatformsPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=%2Fplatforms");
  const platforms = await getPlatforms();

  return (
    <main className="platform-shell">
      <header className="platform-header">
        <a href="/dashboard" aria-label="NxGenVarsity account dashboard">NXGENVARSITY <span>×</span> PRERANA</a>
        <a href="/dashboard">Account</a>
      </header>
      <section className="platform-content" aria-labelledby="platform-title">
        <p className="platform-eyebrow">YOUR LEARNING SPACE</p>
        <h1 id="platform-title">Choose a platform</h1>
        <p className="platform-intro">Welcome{user.fullName ? `, ${user.fullName}` : ""}. Open a learning space with your shared account.</p>
        <div className="platform-grid">
          {platforms.map((platform) => (
            <a className="platform-card" href={`/go/${platform.id}`} key={platform.id}>
              <span className="platform-card-icon" aria-hidden="true">✦</span>
              <span className="platform-card-copy"><strong>{platform.name}</strong><span>{platform.description}</span></span>
              <span className="platform-card-arrow" aria-hidden="true">→</span>
            </a>
          ))}
        </div>
        <p className="platform-account">Signed in as {user.email}</p>
      </section>
    </main>
  );
}
