import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import CursorFlow from "../cursor-flow";
import LearningIllustration from "../login/learning-illustration";
import "../login/login.css";
import "./about.css";

export const metadata: Metadata = {
  title: "About | NxGenVarsity × Prerana",
  description: "Learn about NxGenVarsity and Prerana, a welcoming place to explore technology and build practical skills.",
};

const principles = [
  { number: "01", title: "Make learning feel clear", body: "Break ambitious topics into understandable steps, with a path that makes it easier to keep moving." },
  { number: "02", title: "Learn by building", body: "Put ideas into practice through labs, exercises, and projects that connect to real technical work." },
  { number: "03", title: "Grow with purpose", body: "Connect new knowledge to confidence, community, and the opportunities you want to pursue." },
];

export default function AboutPage() {
  return (
    <main className="about-page">
      <CursorFlow />
      <header className="about-header">
        <Link className="about-brand" href="/" aria-label="NxGenVarsity and Prerana home">
          <Image src="/brand/nxgenvarsity-logo.png" alt="NxGenVarsity" width={176} height={61} priority />
          <span aria-hidden="true">&times;</span><strong>PRERANA</strong>
        </Link>
        <nav aria-label="About page navigation"><Link href="/">Home</Link><Link className="about-login-link" href="/login">Log in <span aria-hidden="true">&rarr;</span></Link></nav>
      </header>

      <section className="about-hero" aria-labelledby="about-title">
        <div className="about-hero-copy">
          <span className="about-kicker"><i /> OUR PURPOSE</span>
          <h1 id="about-title">A welcoming place to <em>learn what’s next.</em></h1>
          <p>NxGenVarsity and Prerana bring technology learning into one thoughtful space: clear guidance, useful practice, and a community that helps you keep growing.</p>
          <div className="about-hero-actions"><Link className="about-primary" href="/login?mode=signup">Begin your journey <span aria-hidden="true">&rarr;</span></Link><span>Learn at your pace. Build with purpose.</span></div>
        </div>
        <div className="about-visual" aria-label="Learning through practice and discovery">
          <div className="about-visual-glow" />
          <LearningIllustration />
          <div className="about-visual-note about-note-top"><span>THE IDEA</span><strong>Curiosity</strong></div>
          <div className="about-visual-note about-note-bottom"><span>THE OUTCOME</span><strong>Real confidence <i>↗</i></strong></div>
        </div>
      </section>

      <section className="about-purpose" aria-label="Our approach">
        <div className="about-purpose-label"><span>WHY WE’RE HERE</span><i /></div>
        <p>Technology can open remarkable doors. We’re here to make the first steps clearer, the practice more meaningful, and the next step easier to imagine.</p>
        <div className="about-purpose-mark">N<span>&times;</span>P</div>
      </section>

      <section className="about-principles" aria-labelledby="principles-title">
        <div className="about-section-heading"><span>THE WAY WE LEARN</span><h2 id="principles-title">Thoughtful by design.<br /><em>Practical at every step.</em></h2></div>
        <div className="about-principle-grid">{principles.map((principle) => <article className="about-principle" key={principle.number}><span>{principle.number}</span><div className="about-principle-line" /><h3>{principle.title}</h3><p>{principle.body}</p></article>)}</div>
      </section>

      <section className="about-final-cta"><div><span>READY WHEN YOU ARE</span><h2>Let’s make your next step <em>count.</em></h2></div><Link className="about-primary" href="/login?mode=signup">Explore the learning paths <span aria-hidden="true">&rarr;</span></Link></section>
      <footer className="about-footer"><span>NXGENVARSITY &times; PRERANA</span><span>Learn deeply. Build with purpose.</span><Link href="/">Back to the introduction &larr;</Link></footer>
    </main>
  );
}
