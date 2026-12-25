"use client";

import { HeartHandshake, Lock, ShieldAlert, X } from "lucide-react";

interface SafetyDisclaimerModalProps {
  onClose: () => void;
}

export function SafetyDisclaimerModal({ onClose }: SafetyDisclaimerModalProps) {
  return (
    <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/80 px-4 py-6 backdrop-blur-sm">
      <div className="animate-modal-in flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-amber-200/15 bg-[#121116] shadow-2xl">
        <header className="flex items-center justify-between border-b border-stone-800 px-5 py-4">
          <h2 className="text-base font-semibold text-[#f5f2eb]">
            Safety, Privacy &amp; Disclaimer
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close disclaimer"
            className="text-stone-400 hover:text-stone-200"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-5 overflow-y-auto p-5 text-xs leading-relaxed text-stone-300">
          <section className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <h3 className="text-sm font-semibold text-[#f5f2eb]">
                Peer Support, Not Medical or Crisis Therapy
              </h3>
              <p className="mt-1 text-stone-400">
                NightLantern connects you with everyday peer listeners (or
                Hearth, our AI listener companion when no human is online). We do
                not provide licensed medical advice, diagnosis, or clinical
                therapy. If you are in immediate danger or crisis, please
                contact local emergency services or a free helpline (988 in
                US/Canada, 14416 / 1800-599-0019 in India, 116 123 in the UK, or
                findahelpline.com).
              </p>
            </div>
          </section>

          <section className="flex items-start gap-3">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <h3 className="text-sm font-semibold text-[#f5f2eb]">
                How Your Privacy Works
              </h3>
              <p className="mt-1 text-stone-400">
                1-on-1 conversations between humans are ephemeral—they are not
                saved on our servers once you leave. Hearth conversations and
                personal Memory Notes are only saved if you optionally sign in,
                and you can view, edit, or clear your Memory Notes anytime.
              </p>
            </div>
          </section>

          <section className="flex items-start gap-3">
            <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0 text-amber-200" />
            <div>
              <h3 className="text-sm font-semibold text-[#f5f2eb]">
                Community Rules
              </h3>
              <p className="mt-1 text-stone-400">
                Be kind, patient, and respectful. Harassment, hate speech,
                explicit sexual content, or gender-hunting is strictly
                prohibited and may be blocked or reported.
              </p>
            </div>
          </section>
        </div>

        <div className="border-t border-stone-800 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-amber-400 py-2.5 text-xs font-semibold text-stone-950 transition hover:bg-amber-300"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
