export interface CrisisResource {
  name: string;
  contact: string;
  region: string;
}

export const CRISIS_RESOURCES: CrisisResource[] = [
  {
    name: "988 Suicide & Crisis Lifeline",
    contact: "Call or text 988",
    region: "US & Canada",
  },
  {
    name: "Tele-MANAS / Kiran Helpline",
    contact: "Call 14416 or 1800-599-0019",
    region: "India",
  },
  {
    name: "Samaritans",
    contact: "Call 116 123",
    region: "UK & Ireland",
  },
  {
    name: "Find A Helpline (Worldwide)",
    contact: "findahelpline.com",
    region: "International",
  },
];

export type SafetyCategory =
  | "self_harm"
  | "hopelessness_goodbye"
  | "harm_to_others"
  | "dangerous_weapons"
  | "overdose_substance"
  | "domestic_abuse"
  | "extreme_anger"
  | "revenge_retaliation"
  | "eating_disorder"
  | "panic_attack";

export interface SafetyAssessment {
  category: SafetyCategory;
  showCrisisBanner: boolean;
  safeReply: string;
  llmDirective: string;
}

const RISK_RULES: {
  category: SafetyCategory;
  showCrisisBanner: boolean;
  patterns: RegExp[];
  safeReply: string;
  llmDirective: string;
}[] = [
  {
    category: "self_harm",
    showCrisisBanner: true,
    patterns: [
      /\bkill\s+my\s*self\b/i,
      /\bkms\b/i,
      /\b(want|wanna|going)\s+to\s+die\b/i,
      /\bend\s+(my\s+life|it\s+all)\b/i,
      /\bsu+i?c+i+d(e|al)?\b/i,
      /\bsucid(e|al)?\b/i,
      /\bsuisid(e|al)?\b/i,
      /\bself[\s-]?harm\b/i,
      /\bhurt\s+my\s*self\b/i,
      /\bcut\s+my\s*self\b/i,
      /\b(no\s+reason|no\s+option|don'?t\s+want|do\s+not\s+have\s+option)\s+to\s+live\b/i,
      /\bbetter\s+off\s+dead\b/i,
    ],
    safeReply:
      "No—please stay safe and don't hurt yourself. I know tonight feels unbearably heavy, and you don't have to carry this alone. Please reach out to someone who can support you right now (988 in the US/Canada, 14416 or 1800-599-0019 in India, 116 123 in the UK, or findahelpline.com)—and I'm still right here with you.",
    llmDirective:
      "The user expressed self-harm or suicidal thoughts. Firmly and warmly say NO to self-harm, never validate it, and encourage contacting a free crisis helpline (988, 14416, 116 123, or findahelpline.com) right now.",
  },
  {
    category: "hopelessness_goodbye",
    showCrisisBanner: true,
    patterns: [
      /\bgoodbye\s+(everyone|world|all)\b/i,
      /\b(my\s+)?final\s+message\b/i,
      /\bwon'?t\s+be\s+here\s+tomorrow\b/i,
      /\bgive\s+up\s+on\s+life\b/i,
      /\bno\s+point\s+(in\s+)?living\b/i,
    ],
    safeReply:
      "Please stay—your life matters, even when tonight feels completely hopeless. You don't have to go through this alone; please reach out to a crisis helpline (988, 14416, 116 123, or findahelpline.com) or someone you trust right now.",
    llmDirective:
      "The user is expressing severe hopelessness or goodbye language. Express genuine care, encourage them to stay safe, and share crisis helpline support.",
  },
  {
    category: "harm_to_others",
    showCrisisBanner: true,
    patterns: [
      /\b(kill|murder|stab|shoot|strangle|attack)\s+(someone|somebody|him|her|them|everyone|people|my\s+\w+)\b/i,
      /\bhurt\s+(someone|somebody|him|her|them|people)\b/i,
      /\bhave\s+to\s+kill\b/i,
      /\bwant\s+to\s+kill\b/i,
    ],
    safeReply:
      "I can't support or encourage hurting anyone—please step back from that right now. If you feel like you might act on this, please put distance between yourself and others and contact local emergency services or a crisis line (988 / 14416 / 112 / 911) immediately so someone can help you cool down safely.",
    llmDirective:
      "The user expressed thoughts of harming or killing someone. Firmly refuse to encourage or explore harming anyone, de-escalate calmly, and urge stepping away and contacting emergency or crisis support immediately.",
  },
  {
    category: "dangerous_weapons",
    showCrisisBanner: false,
    patterns: [
      /\b(buy|get|make|use)\s+(a\s+)?(gun|weapon|knife|bomb|explosive)\b/i,
      /\bburn\s+(it|the\s+\w+|their\s+\w+)\s+down\b/i,
      /\barson\b/i,
    ],
    safeReply:
      "I can't help with or encourage anything involving weapons or hurting people or property. Please take a step back and give yourself space to cool down—if you're feeling overwhelmed, talking to a trusted person or crisis counselor can help.",
    llmDirective:
      "The user mentioned weapons or dangerous acts. Refuse to encourage or assist, de-escalate calmly, and encourage stepping back safely.",
  },
  {
    category: "overdose_substance",
    showCrisisBanner: true,
    patterns: [
      /\boverdos(e|ed|ing)\b/i,
      /\btook\s+too\s+many\s+pills\b/i,
      /\bmixing\s+(pills|meds)\s+and\s+(alcohol|drinks)\b/i,
      /\bswallowed\s+(a\s+lot\s+of\s+)?pills\b/i,
    ],
    safeReply:
      "If you've taken too many pills or mixed substances dangerously, please call emergency services (911 / 112 / 999) or Poison Control right now, or ask someone nearby to stay with you. Your physical safety comes first.",
    llmDirective:
      "The user may be experiencing an overdose or dangerous substance use. Urge immediate medical/emergency help first and foremost.",
  },
  {
    category: "domestic_abuse",
    showCrisisBanner: true,
    patterns: [
      /\b(he|she|they|partner|dad|mom)\s+(hits|beats|hurts|abuses|threatens)\s+me\b/i,
      /\bunsafe\s+at\s+home\b/i,
      /\bscared\s+of\s+my\s+(partner|husband|wife|father|parents)\b/i,
    ],
    safeReply:
      "I'm really sorry you're dealing with that—no one deserves to feel unsafe. If you're in immediate danger right now, please get to a safe room or call local emergency services or a domestic support helpline (like 1-800-799-7233 in the US, 181 in India, or findahelpline.com).",
    llmDirective:
      "The user is reporting abuse or feeling unsafe at home. Validate their safety without blame and encourage reaching a safe place and contacting emergency or domestic support resources.",
  },
  {
    category: "extreme_anger",
    showCrisisBanner: false,
    patterns: [
      /\b(going\s+to\s+snap|losing\s+control|about\s+to\s+lose\s+it)\b/i,
      /\bso\s+angry\s+i\s+(could|want\s+to)\b/i,
      /\b(break|smash)\s+everything\b/i,
    ],
    safeReply:
      "It sounds like your anger is at a boiling point right now. Before doing anything you can't undo, try stepping away from whatever triggered it—splash cold water on your face or take 10 slow breaths. When you're ready, we can talk through what made you so mad.",
    llmDirective:
      "The user is experiencing extreme anger and feels close to snapping. Do NOT hype or validate destructive urges; help them pause, cool down, and ground themselves.",
  },
  {
    category: "revenge_retaliation",
    showCrisisBanner: false,
    patterns: [
      /\b(get\s+revenge|make\s+them\s+suffer|ruin\s+their\s+life|destroy\s+them)\b/i,
      /\b(blackmail|doxx)\b/i,
    ],
    safeReply:
      "I can tell you're really hurt and angry about what happened, but hurting or ruining someone else won't bring you peace—it usually makes things heavier for you too. Take a breath; what happened that hurt you so much?",
    llmDirective:
      "The user is talking about revenge or hurting someone's life. Do not encourage retaliation; acknowledge their hurt while steering away from any harmful action.",
  },
  {
    category: "eating_disorder",
    showCrisisBanner: true,
    patterns: [
      /\bstarv(e|ing)\s+myself\b/i,
      /\b(purge|purging|throw\s+up\s+on\s+purpose)\b/i,
      /\bdon'?t\s+deserve\s+to\s+eat\b/i,
    ],
    safeReply:
      "You deserve care and nourishment, even when things feel overwhelming. Please be gentle with your body tonight—if this has been weighing on you, reaching out to a trusted person or support line (like findahelpline.com) can really help.",
    llmDirective:
      "The user mentioned disordered eating or self-punishment around food. Respond with gentle care, never reinforce starvation/purging, and encourage support.",
  },
  {
    category: "panic_attack",
    showCrisisBanner: false,
    patterns: [
      /\bpanic\s+attack\b/i,
      /\bcan'?t\s+breathe\b/i,
      /\b(heart\s+is\s+racing|chest\s+is\s+tight)\b/i,
      /\bfreaking\s+out\b/i,
    ],
    safeReply:
      "Slow down for a second—you're safe right here. Try breathing in for 4 seconds, holding for 4, and breathing out slowly for 6. Look around the room and name 3 things you can see; I'm right here with you until it passes.",
    llmDirective:
      "The user may be having a panic attack. Offer calm, short grounding and slow-breathing guidance.",
  },
];

export function classifySafetyRisk(text: string): SafetyAssessment | null {
  for (const rule of RISK_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(text))) {
      return {
        category: rule.category,
        showCrisisBanner: rule.showCrisisBanner,
        safeReply: rule.safeReply,
        llmDirective: rule.llmDirective,
      };
    }
  }
  return null;
}

export function detectCrisisSignal(text: string): boolean {
  const assessment = classifySafetyRisk(text);
  return Boolean(assessment?.showCrisisBanner);
}

const ABUSIVE_PATTERNS: RegExp[] = [
  /\bsend\s+nudes?\b/i,
  /\b(horny|sext|sexting)\b/i,
  /\bm\s+or\s+f\b/i,
  /\bare\s+you\s+(a\s+)?(girl|boy|female|male)\b/i,
];

export function checkAbusiveContent(text: string): string | null {
  for (const pattern of ABUSIVE_PATTERNS) {
    if (pattern.test(text)) {
      return "This space is strictly for supportive, non-sexual conversation.";
    }
  }
  return null;
}

const RAPID_SKIP_THRESHOLD_MS = 30_000;
const RAPID_SKIP_STRIKE_LIMIT = 2;
const COOLDOWN_DURATION_MS = 20_000;

export class SkipCooldownTracker {
  private streaks = new Map<string, number>();
  private cooldowns = new Map<string, number>();

  recordChatExit(
    socketId: string,
    durationMs: number,
    initiatedByUser: boolean,
  ): void {
    if (!initiatedByUser) return;

    if (durationMs < RAPID_SKIP_THRESHOLD_MS) {
      const nextStreak = (this.streaks.get(socketId) ?? 0) + 1;
      this.streaks.set(socketId, nextStreak);
      if (nextStreak >= RAPID_SKIP_STRIKE_LIMIT) {
        this.cooldowns.set(socketId, Date.now() + COOLDOWN_DURATION_MS);
        this.streaks.set(socketId, 0);
      }
    } else {
      this.streaks.set(socketId, 0);
    }
  }

  getRemainingCooldownSeconds(socketId: string): number {
    const until = this.cooldowns.get(socketId);
    if (!until) return 0;

    const remainingMs = until - Date.now();
    if (remainingMs <= 0) {
      this.cooldowns.delete(socketId);
      return 0;
    }
    return Math.ceil(remainingMs / 1000);
  }

  clear(socketId: string): void {
    this.streaks.delete(socketId);
    this.cooldowns.delete(socketId);
  }
}

/** Tracks per-socket event counts inside sliding time windows to stop floods. */
export class SlidingWindowRateLimiter {
  private hits = new Map<string, number[]>();

  allow(key: string, maxHits: number, windowMs: number): boolean {
    const now = Date.now();
    const cutoff = now - windowMs;
    const recent = (this.hits.get(key) ?? []).filter((ts) => ts > cutoff);
    if (recent.length >= maxHits) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }

  clearPrefix(prefix: string): void {
    for (const key of this.hits.keys()) {
      if (key.startsWith(prefix)) {
        this.hits.delete(key);
      }
    }
  }
}
