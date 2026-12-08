"use client";

import { useEffect, useRef, useState } from "react";
import {
  formatShippedCount,
  subscribeShippedPackages,
} from "@/lib/shipped-packages";

function useCountUp(target: number, play: number, enabled: boolean) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!enabled) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || target <= 0) {
      setValue(target);
      return;
    }

    const start = performance.now();
    const duration = Math.min(1600, 800 + target.toString().length * 80);
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setValue(Math.round(eased * target));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    setValue(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, play, enabled]);

  return value;
}

export function PackagesShipped() {
  const ref = useRef<HTMLButtonElement>(null);
  const [count, setCount] = useState(0);
  const [seen, setSeen] = useState(false);
  const [play, setPlay] = useState(0);
  const shown = useCountUp(count, play, seen);

  useEffect(() => {
    return subscribeShippedPackages(
      (next) => setCount(next),
      () => {},
    );
  }, []);

  useEffect(() => {
    const node = ref.current;
    if (!node || count <= 0) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) setSeen(true);
      },
      { threshold: 0.45 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [count]);

  if (count <= 0) return null;

  return (
    <button
      ref={ref}
      type="button"
      id="shipped"
      onClick={() => setPlay((next) => next + 1)}
      aria-label={`${formatShippedCount(count)} packages shipped. Activate to count again.`}
      className="group mt-8 w-full border border-white/15 bg-[#141414] px-5 py-6 text-left transition duration-300 hover:-translate-y-0.5 hover:border-neon focus-visible:border-neon focus-visible:outline-none sm:mt-12 sm:px-8 sm:py-8"
    >
      <p className="font-[family-name:var(--font-bebas)] text-[clamp(3.5rem,10vw,7.5rem)] leading-none text-neon transition duration-300 group-hover:[text-shadow:0_0_28px_var(--neon-glow)] group-focus-visible:[text-shadow:0_0_28px_var(--neon-glow)]">
        <span aria-hidden className="whitespace-nowrap">
          {formatShippedCount(shown)}
        </span>
      </p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-[family-name:var(--font-anton)] text-sm uppercase tracking-[0.16em] text-white sm:text-base">
            Packages shipped
          </p>
          <p className="mt-1 font-[family-name:var(--font-ibm-plex)] text-xs text-text-dim sm:text-sm">
            Already out the door, across India. Tap to count again.
          </p>
        </div>
        <span className="font-[family-name:var(--font-space-mono)] text-[10px] uppercase tracking-[0.2em] text-neon opacity-70 transition group-hover:opacity-100">
          Run count
        </span>
      </div>
      <div className="mt-5 h-1.5 overflow-hidden bg-white/10">
        <div
          key={seen ? play : "idle"}
          className={`h-full w-full origin-left bg-neon ${seen ? "animate-count-bar" : "scale-x-0"}`}
        />
      </div>
    </button>
  );
}
