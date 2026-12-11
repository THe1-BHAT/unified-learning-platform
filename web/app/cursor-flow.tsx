"use client";

import { useEffect, useRef } from "react";

export default function CursorFlow() {
  const glowRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const glow = glowRef.current;
    if (!glow) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isTouch = window.matchMedia("(pointer: coarse)");
    if (reduceMotion.matches || isTouch.matches) return;

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      glow.style.setProperty("--cursor-glow-x", `${event.clientX}px`);
      glow.style.setProperty("--cursor-glow-y", `${event.clientY}px`);
      glow.style.opacity = "1";
    };
    const onLeave = () => { glow.style.opacity = "0"; };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <div className="cursor-flow" aria-hidden="true"><span ref={glowRef} /></div>;
}
