"use client";

import Image from "next/image";
import Link from "next/link";
import LearningIllustration from "./login/learning-illustration";
import CursorFlow from "./cursor-flow";
import LotusWelcome from "./lotus-welcome";

const paths = [
  {
    number: "01",
    label: "CYBERSECURITY",
    title: "Think like a defender.",
    body: "Build practical security skills through clear lessons, guided labs, and real-world scenarios.",
    tags: ["Security foundations", "Hands-on labs", "Career direction"],
    className: "path-cyber",
  },
  {
    number: "02",
    label: "DATA ENGINEERING & MLOPS",
    title: "Take data into production.",
    body: "Learn how modern data systems and machine learning workflows are designed, built, and operated.",
    tags: ["Data systems", "ML workflows", "Production practice"],
    className: "path-data",
  },
];

const steps = [
  { number: "01", title: "Find your path", body: "Start with a clear route through a topic, with room to explore what interests you." },
  { number: "02", title: "Practice for real", body: "Turn concepts into confidence with guided labs, projects, and useful feedback." },
  { number: "03", title: "Keep growing", body: "Track your progress and connect new skills to the work you want to do next." },
];

export default function IntroExperience() {
  return (
    <LotusWelcome>
      <main className="intro-page">
        <CursorFlow />
        <div className="intro-glow intro-glow-a" aria-hidden="true" />
        <div className="intro-glow intro-glow-b" aria-hidden="true" />
        <header className="intro-header">
          <Link className="intro-brand" href="/" aria-label="NxGenVarsity and Prerana home">
            <Image src="/brand/nxgenvarsity-logo.png" alt="NxGenVarsity" width={176} height={61} priority />
            <span aria-hidden="true">&times;</span><strong>PRERANA</strong>
          </Link>
          <nav className="intro-nav" aria-label="Main navigation">
            <Link className="intro-about-button" href="/about">About</Link>
            <Link className="intro-login" href="/login">Log in</Link>
          </nav>
        </header>

        <section className="intro-hero" aria-labelledby="intro-title">
          <div className="intro-copy">
            <div className="intro-kicker"><span aria-hidden="true">✦</span> LEARN <i /> PRACTICE <i /> GROW</div>
            <h1 id="intro-title">Together towards a <em>Smarter</em> Tomorrow</h1>
            <p className="intro-lede">Your next idea starts here. Explore technology, build useful skills, and find your place in a community learning for what comes next.</p>
            <div className="intro-actions">
              <Link className="intro-primary" href="/login?mode=signup">Get started <span aria-hidden="true">&rarr;</span></Link>
              <Link className="intro-secondary" href="/login">I already have an account</Link>
            </div>
            <div className="intro-proof"><span className="intro-proof-mark">NX</span><p><strong>Made for curious minds</strong><small>Guided learning, real practice, and room to grow.</small></p></div>
          </div>

          <div className="intro-art" aria-label="A preview of the learning studio">
            <div className="intro-art-orbit intro-art-orbit-one" aria-hidden="true" />
            <div className="intro-art-orbit intro-art-orbit-two" aria-hidden="true" />
            <div className="art-caption"><span>YOUR LEARNING STUDIO</span><strong>Curiosity in. Possibility out.</strong></div>
            <LearningIllustration />
            <div className="intro-float-card intro-progress-card"><span className="intro-card-label">YOUR NEXT STEP</span><strong>Build a little every day.</strong><div className="intro-progress-line"><i /></div><small>Foundations <b>→</b> Real-world practice</small></div>
            <div className="intro-float-card intro-course-card"><span className="course-card-icon">✳</span><span><small>LEARNING PATH</small><strong>Cybersecurity</strong></span><span className="course-card-arrow">&rarr;</span></div>
            <div className="intro-float-chip"><span className="intro-chip-dot" /> Practice makes progress</div>
          </div>
        </section>

        <section className="intro-proof-strip" aria-label="What you will find here">
          <div><strong>Learn clearly</strong><span>Structured paths that make big topics manageable.</span></div>
          <div><strong>Build confidently</strong><span>Practice with labs and projects grounded in real work.</span></div>
          <div><strong>Grow together</strong><span>Connect your skills to your next opportunity.</span></div>
        </section>

        <section className="intro-pathways" id="paths" aria-labelledby="paths-title">
          <div className="intro-section-intro"><div><span className="intro-eyebrow">CHOOSE YOUR STARTING POINT</span><h2 id="paths-title">Two paths. <em>One place to grow.</em></h2></div><p>Explore a focused learning journey, then shape it around the future you want to build.</p></div>
          <div className="intro-path-grid">
            {paths.map((path) => (
              <article className={`intro-path-card ${path.className}`} key={path.number}>
                <div className="path-card-top"><span>{path.label}</span><b>{path.number}</b></div>
                <h3>{path.title}</h3><p>{path.body}</p>
                <div className="path-tags">{path.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                <Link href="/login?mode=signup" aria-label={`Explore ${path.label}`}>Explore this path <span aria-hidden="true">&rarr;</span></Link>
              </article>
            ))}
          </div>
        </section>

        <section className="intro-method" aria-labelledby="method-title">
          <div className="intro-method-heading"><span className="intro-eyebrow">A SIMPLE WAY FORWARD</span><h2 id="method-title">Small steps.<br /><em>Meaningful momentum.</em></h2><Link href="/about">Get to know us <span aria-hidden="true">&rarr;</span></Link></div>
          <div className="intro-steps">{steps.map((step) => <article className="intro-step" key={step.number}><span>{step.number}</span><h3>{step.title}</h3><p>{step.body}</p></article>)}</div>
        </section>

        <section className="intro-cta" aria-label="Start learning">
          <div><span className="intro-eyebrow">YOUR NEXT CHAPTER STARTS HERE</span><h2>Bring your curiosity.<br /><em>We’ll help with the rest.</em></h2></div>
          <Link className="intro-primary" href="/login?mode=signup">Start learning <span aria-hidden="true">&rarr;</span></Link>
        </section>
        <footer className="intro-footer"><span>NXGENVARSITY &times; PRERANA</span><span>Learn deeply. Build with purpose.</span><Link href="/login">Join the learning community &rarr;</Link></footer>
      </main>
    </LotusWelcome>
  );
}