"use client";

import { useEffect, useRef } from "react";

export function LanternCursor() {
  const layerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;

    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (!isFinePointer || prefersReduced) return;

    let rafId: number | null = null;
    let latestX = -500;
    let latestY = -500;
    let visible = false;

    const updatePosition = () => {
      rafId = null;
      el.style.setProperty("--cursor-x", `${latestX}px`);
      el.style.setProperty("--cursor-y", `${latestY}px`);
      el.style.opacity = visible ? "1" : "0";
    };

    const onMouseMove = (e: MouseEvent) => {
      latestX = e.clientX;
      latestY = e.clientY;
      visible = true;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updatePosition);
      }
    };

    const onMouseLeave = () => {
      visible = false;
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updatePosition);
      }
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onMouseLeave);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 opacity-0 transition-opacity duration-300"
      style={{
        background:
          "radial-gradient(280px circle at var(--cursor-x, -500px) var(--cursor-y, -500px), rgba(251, 191, 36, calc(0.05 + var(--lantern-warmth, 0.5) * 0.14)), rgba(245, 158, 11, calc(var(--lantern-warmth, 0.5) * 0.05)) 45%, transparent 75%)",
      }}
    />
  );
}
