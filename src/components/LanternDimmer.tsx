"use client";

import { useEffect, useState } from "react";
import { Flame } from "lucide-react";

const STORAGE_KEY = "nightlantern_warmth";
const DEFAULT_WARMTH = 50;

function applyWarmthToRoot(value: number) {
  const clamped = Math.min(100, Math.max(0, value));
  document.documentElement.style.setProperty(
    "--lantern-warmth",
    (clamped / 100).toFixed(2),
  );
}

interface LanternDimmerProps {
  compact?: boolean;
}

export function LanternDimmer({ compact = false }: LanternDimmerProps) {
  const [warmth, setWarmth] = useState(DEFAULT_WARMTH);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const parsed = Number.parseInt(saved, 10);
      if (!Number.isNaN(parsed)) {
        const clamped = Math.min(100, Math.max(0, parsed));
        setWarmth(clamped);
        applyWarmthToRoot(clamped);
      }
    } else {
      applyWarmthToRoot(DEFAULT_WARMTH);
    }

    const handleSync = (e: Event) => {
      const next = (e as CustomEvent<number>).detail;
      if (typeof next === "number") {
        setWarmth(next);
      }
    };

    window.addEventListener("nightlantern:warmth-change", handleSync);
    return () =>
      window.removeEventListener("nightlantern:warmth-change", handleSync);
  }, []);

  const handleChange = (nextValue: number) => {
    const clamped = Math.min(100, Math.max(0, nextValue));
    setWarmth(clamped);
    applyWarmthToRoot(clamped);
    window.localStorage.setItem(STORAGE_KEY, String(clamped));
    window.dispatchEvent(
      new CustomEvent("nightlantern:warmth-change", { detail: clamped }),
    );
  };

  const glowOpacity = (0.15 + (warmth / 100) * 0.75).toFixed(2);

  return (
    <div
      className={`group inline-flex items-center gap-2 rounded-full border border-stone-800/90 bg-[#121116]/90 px-3 py-1.5 shadow-sm backdrop-blur transition-colors hover:border-amber-400/35 ${
        compact ? "w-36 sm:w-44" : "w-40 sm:w-52"
      }`}
      title={`Room light: ${warmth}% (slide left to dim, right for warmer yellow glow)`}
    >
      <span
        className="text-[10px] font-medium text-stone-500 select-none"
        aria-hidden="true"
      >
        Dim
      </span>

      <div className="relative flex h-5 flex-1 items-center">
        {/* Track */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-stone-500 via-amber-500 to-amber-300 transition-[width] duration-75"
            style={{ width: `${warmth}%` }}
          />
        </div>

        {/* Glowing Lantern Knob */}
        <div
          className="pointer-events-none absolute top-1/2 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-amber-300/70 bg-[#1a1712] text-amber-300 transition-[left] duration-75"
          style={{
            left: `${warmth}%`,
            boxShadow: `0 0 ${Math.round(4 + (warmth / 100) * 14)}px rgba(251, 191, 36, ${glowOpacity})`,
          }}
        >
          <Flame className="h-3 w-3 fill-amber-400/40" />
        </div>

        {/* Native accessible range input */}
        <input
          type="range"
          min={0}
          max={100}
          value={warmth}
          onChange={(e) => handleChange(Number(e.target.value))}
          aria-label="Adjust room lantern warmth"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>

      <span
        className="text-[10px] font-medium text-amber-300/80 select-none"
        aria-hidden="true"
      >
        Warm
      </span>
    </div>
  );
}
