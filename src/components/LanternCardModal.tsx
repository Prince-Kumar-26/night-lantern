"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Sparkles, X } from "lucide-react";

interface LanternCardModalProps {
  initialMoods: string[];
  onClose: () => void;
}

const REFLECTION_OPTIONS = [
  "left a little lighter",
  "got it off my chest",
  "someone actually listened",
  "still awake, but less alone",
];

type CardFormat = "story" | "square";

function drawLanternCard(
  canvas: HTMLCanvasElement,
  options: {
    format: CardFormat;
    timeLabel: string;
    showTime: boolean;
    mood: string;
    reflection: string;
  },
) {
  const width = 1080;
  const height = options.format === "story" ? 1920 : 1080;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Deep night sky background
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#070b14");
  bg.addColorStop(0.55, "#0d1526");
  bg.addColorStop(1, "#090d16");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft warm lantern glow
  const glow = ctx.createRadialGradient(
    width / 2,
    height * 0.36,
    20,
    width / 2,
    height * 0.36,
    460,
  );
  glow.addColorStop(0, "rgba(245, 158, 11, 0.22)");
  glow.addColorStop(0.5, "rgba(245, 158, 11, 0.06)");
  glow.addColorStop(1, "rgba(245, 158, 11, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Subtle border frame
  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 56, width - 112, height - 112);

  // Lantern emblem circle
  const centerY = options.format === "story" ? height * 0.32 : height * 0.26;
  ctx.beginPath();
  ctx.arc(width / 2, centerY, 44, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(245, 158, 11, 0.14)";
  ctx.fill();
  ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#fbbf24";
  ctx.font = "600 38px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("✦", width / 2, centerY + 13);

  // Quote text
  const textStartY = options.format === "story" ? height * 0.46 : height * 0.44;
  const line1 = options.showTime
    ? `Talked at ${options.timeLabel}`
    : "Had a quiet late-night talk";
  const line2 = `about ${options.mood.toLowerCase()} —`;
  const line3 = `${options.reflection}.`;

  ctx.fillStyle = "#f1f5f9";
  ctx.font = "600 54px sans-serif";
  ctx.fillText(line1, width / 2, textStartY);
  ctx.fillText(line2, width / 2, textStartY + 76);

  ctx.fillStyle = "#fcd34d";
  ctx.font = "700 58px sans-serif";
  ctx.fillText(line3, width / 2, textStartY + 162);

  // Footer brand
  const footerY = height - 140;
  ctx.fillStyle = "#94a3b8";
  ctx.font = "500 30px sans-serif";
  ctx.fillText("NightLantern · Anonymous Peer Support", width / 2, footerY);
  ctx.fillStyle = "#64748b";
  ctx.font = "400 24px sans-serif";
  ctx.fillText(
    "100% free · No profiles · Zero personal info",
    width / 2,
    footerY + 44,
  );
}

export function LanternCardModal({
  initialMoods,
  onClose,
}: LanternCardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [format, setFormat] = useState<CardFormat>("story");
  const [reflection, setReflection] = useState(REFLECTION_OPTIONS[0]);
  const [showTime, setShowTime] = useState(true);
  const [mood, setMood] = useState(initialMoods[0] || "what's on my mind");
  const [timeLabel] = useState(() =>
    new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
  );

  useEffect(() => {
    if (!canvasRef.current) return;
    drawLanternCard(canvasRef.current, {
      format,
      timeLabel,
      showTime,
      mood: mood.trim() || "life lately",
      reflection,
    });
  }, [format, timeLabel, showTime, mood, reflection]);

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL("image/png");
    const link = document.createElement("a");
    link.download = `nightlantern-card-${format}.png`;
    link.href = url;
    link.click();
  };

  return (
    <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/80 px-4 py-6 backdrop-blur-sm">
      <div className="animate-modal-in flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-amber-200/15 bg-[#121116] shadow-2xl">
        <header className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-semibold text-slate-100">
              Shareable Lantern Card (Zero Personal Info)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close card generator"
            className="text-slate-400 hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-5 md:grid-cols-12">
          {/* Preview */}
          <div className="flex items-center justify-center rounded-2xl border border-slate-800 bg-slate-950/70 p-4 md:col-span-6">
            <canvas
              ref={canvasRef}
              className={`rounded-xl shadow-lg ${
                format === "story"
                  ? "max-h-80 w-auto"
                  : "max-h-72 w-auto"
              }`}
            />
          </div>

          {/* Controls */}
          <div className="flex flex-col justify-between space-y-4 md:col-span-6">
            <div className="space-y-4">
              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-300">
                  Card Size
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormat("story")}
                    className={`rounded-xl border py-2 text-xs font-medium transition ${
                      format === "story"
                        ? "border-amber-400/70 bg-amber-500/15 text-amber-200"
                        : "border-slate-800 bg-slate-950/60 text-slate-400"
                    }`}
                  >
                    Story (9:16)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormat("square")}
                    className={`rounded-xl border py-2 text-xs font-medium transition ${
                      format === "square"
                        ? "border-amber-400/70 bg-amber-500/15 text-amber-200"
                        : "border-slate-800 bg-slate-950/60 text-slate-400"
                    }`}
                  >
                    Square (1:1)
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="lantern-mood"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Topic (no personal details)
                </label>
                <input
                  id="lantern-mood"
                  type="text"
                  maxLength={28}
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs text-slate-100 focus:border-amber-400/60 focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-300">
                  How did it feel?
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {REFLECTION_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setReflection(opt)}
                      className={`rounded-full border px-3 py-1 text-xs transition ${
                        reflection === opt
                          ? "border-amber-400/70 bg-amber-500/15 text-amber-200"
                          : "border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={showTime}
                  onChange={(e) => setShowTime(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-950 accent-amber-500"
                />
                Include time ({timeLabel})
              </label>
            </div>

            <button
              type="button"
              onClick={handleDownload}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
            >
              <Download className="h-4 w-4" />
              Download PNG Card
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
