"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

const getReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const subscribeToReducedMotion = (onChange: () => void) => {
  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
};

export default function LotusWelcome() {
  const router = useRouter();
  const reducedMotion = useSyncExternalStore(subscribeToReducedMotion, getReducedMotion, () => false);
  const [stage, setStage] = useState<"blooming" | "leaving" | "hidden">("blooming");
  const [showSplash, setShowSplash] = useState(false);
  const started = useRef(false);
  const initialized = useRef(false);
  const revealTimer = useRef<number | undefined>(undefined);
  const hideTimer = useRef<number | undefined>(undefined);

  const reveal = useCallback(() => {
    if (started.current) return;
    started.current = true;
    if (revealTimer.current !== undefined) window.clearTimeout(revealTimer.current);
    setStage("leaving");
    hideTimer.current = window.setTimeout(() => router.replace("/login"), 900);
  }, [router]);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const sessionKey = "nxv-lotus-welcome-shown";
    if (window.sessionStorage.getItem(sessionKey)) {
      router.replace("/login");
      return;
    }
    window.sessionStorage.setItem(sessionKey, "1");
    if (reducedMotion) {
      router.replace("/login");
      return;
    }
    setShowSplash(true);
    revealTimer.current = window.setTimeout(reveal, 7400);
    return () => {
      if (revealTimer.current !== undefined) window.clearTimeout(revealTimer.current);
      if (hideTimer.current !== undefined) window.clearTimeout(hideTimer.current);
    };
  }, [reveal, reducedMotion, router]);

  return (
    <>
      {showSplash && !reducedMotion && stage !== "hidden" && (
        <section className={`lotus-splash${stage === "leaving" ? " is-leaving" : ""}`} role="dialog" aria-modal="true" aria-labelledby="lotus-welcome-title">
          <div className="lotus-splash-shade" aria-hidden="true" />
          <div className="lotus-splash-aurora" aria-hidden="true" />
          <div className="lotus-splash-bloom-finish" aria-hidden="true">
            <LotusBloomIllustration />
            <span className="lotus-finish-halo" />
            <span className="lotus-finish-ring lotus-finish-ring-one" />
            <span className="lotus-finish-ring lotus-finish-ring-two" />
            <span className="lotus-finish-flare" />
          </div>
          <div className="lotus-splash-brand" aria-label="NxGenVarsity and Prerana">
            <Image src="/brand/nxgenvarsity-logo.png" alt="NxGenVarsity" width={176} height={61} priority />
            <span className="lotus-splash-cross" aria-hidden="true">&times;</span>
            <span className="lotus-splash-prerana">
              <svg viewBox="0 0 40 35" aria-hidden="true">
                <path d="M20 27C11 22 9 14 14 7c4 3 6 7 6 12 0-7 3-12 8-15 4 7 1 16-8 23Z" />
                <path d="M7 18c4 0 8 3 13 9-7 1-12-2-15-7M33 18c-4 0-8 3-13 9 7 1 12-2 15-7M8 29h24" />
              </svg>
              <span>PRERANA</span>
            </span>
          </div>
          <div className="lotus-splash-center">
            <p className="lotus-splash-kicker">A NEW BEGINNING IS UNFOLDING</p>
            <div className="lotus-splash-copy">
              <h1 id="lotus-welcome-title">A new chapter<br />is <em>unfolding.</em></h1>
              <p>Let curiosity take root. See where you grow.</p>
            </div>
          </div>
          <div className="lotus-splash-actions">
            <button className="lotus-splash-skip" type="button" autoFocus onClick={reveal}>Enter your learning space <span aria-hidden="true">&rarr;</span></button>
            <span className="lotus-splash-footnote">LEARN &middot; PRACTICE &middot; GROW</span>
          </div>
        </section>
      )}
    </>
  );
}

function LotusBloomIllustration() {
  return (
    <svg className="lotus-cinematic-flower" viewBox="0 0 600 560" preserveAspectRatio="none" focusable="false" aria-hidden="true">
      <defs>
        <linearGradient id="lotus-petal-rose" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff0f6" /><stop offset=".38" stopColor="#f273aa" /><stop offset="1" stopColor="#9d285f" /></linearGradient>
        <linearGradient id="lotus-petal-pink" x1="0" y1="0" x2=".8" y2="1"><stop stopColor="#ffe8f1" /><stop offset=".42" stopColor="#f49abb" /><stop offset="1" stopColor="#bd3e78" /></linearGradient>
        <linearGradient id="lotus-petal-deep" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f7b0cf" /><stop offset=".52" stopColor="#d74f8c" /><stop offset="1" stopColor="#76234e" /></linearGradient>
        <radialGradient id="lotus-petal-core"><stop stopColor="#fff1b5" /><stop offset=".45" stopColor="#e9bb6b" /><stop offset="1" stopColor="#9b6539" /></radialGradient>
      </defs>
      <g className="lotus-cinematic-petal lotus-petal-outer-left"><path d="M300 500C174 482 52 393 22 280C151 323 261 420 300 500Z" fill="url(#lotus-petal-deep)" /></g>
      <g className="lotus-cinematic-petal lotus-petal-mid-left"><path d="M300 500C202 456 106 342 88 196C214 270 292 394 300 500Z" fill="url(#lotus-petal-pink)" /></g>
      <g className="lotus-cinematic-petal lotus-petal-inner-left"><path d="M300 500C240 430 187 276 240 132C292 235 313 393 300 500Z" fill="url(#lotus-petal-rose)" /></g>
      <g className="lotus-cinematic-petal lotus-petal-center"><path d="M300 500C252 416 263 241 300 50C337 241 348 416 300 500Z" fill="url(#lotus-petal-rose)" /></g>
      <g className="lotus-cinematic-petal lotus-petal-inner-right"><path d="M300 500C360 430 413 276 360 132C308 235 287 393 300 500Z" fill="url(#lotus-petal-pink)" /></g>
      <g className="lotus-cinematic-petal lotus-petal-mid-right"><path d="M300 500C398 456 494 342 512 196C386 270 308 394 300 500Z" fill="url(#lotus-petal-rose)" /></g>
      <g className="lotus-cinematic-petal lotus-petal-outer-right"><path d="M300 500C426 482 548 393 578 280C449 323 339 420 300 500Z" fill="url(#lotus-petal-deep)" /></g>
      <ellipse className="lotus-cinematic-core" cx="300" cy="486" rx="35" ry="13" fill="url(#lotus-petal-core)" />
    </svg>
  );
}
