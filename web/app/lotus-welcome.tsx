"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Image from "next/image";

const getReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const subscribeToReducedMotion = (onChange: () => void) => {
  const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  mediaQuery.addEventListener("change", onChange);
  return () => mediaQuery.removeEventListener("change", onChange);
};

export default function LotusWelcome({ children }: { children: ReactNode }) {
  const reducedMotion = useSyncExternalStore(subscribeToReducedMotion, getReducedMotion, () => false);
  const [stage, setStage] = useState<"blooming" | "leaving" | "hidden">("blooming");
  const [pageRevealed, setPageRevealed] = useState(false);
  const started = useRef(false);
  const revealTimer = useRef<number | undefined>(undefined);
  const hideTimer = useRef<number | undefined>(undefined);

  const reveal = useCallback(() => {
    if (started.current) return;
    started.current = true;
    if (revealTimer.current !== undefined) window.clearTimeout(revealTimer.current);
    setPageRevealed(true);
    setStage("leaving");
    hideTimer.current = window.setTimeout(() => setStage("hidden"), 950);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    revealTimer.current = window.setTimeout(reveal, 7400);
    return () => {
      if (revealTimer.current !== undefined) window.clearTimeout(revealTimer.current);
      if (hideTimer.current !== undefined) window.clearTimeout(hideTimer.current);
    };
  }, [reveal, reducedMotion]);

  return (
    <>
      <div className={`intro-content${pageRevealed || reducedMotion ? " is-revealed" : ""}`} aria-hidden={!pageRevealed && !reducedMotion} inert={!pageRevealed && !reducedMotion}>
        {children}
      </div>
      {!reducedMotion && stage !== "hidden" && (
        <section className={`lotus-splash${stage === "leaving" ? " is-leaving" : ""}`} role="dialog" aria-modal="true" aria-labelledby="lotus-welcome-title">
          <Image className="lotus-splash-image" src="/brand/lotus-bloom.gif" alt="" fill unoptimized priority sizes="100vw" />
          <div className="lotus-splash-shade" aria-hidden="true" />
          <div className="lotus-splash-aurora" aria-hidden="true" />
          <div className="lotus-splash-bloom-finish" aria-hidden="true">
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
