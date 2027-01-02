import type { IntentRole } from "../lib/types";
import { classifySafetyRisk, type SafetyAssessment } from "./safety";

export interface HearthTurn {
  role: "user" | "assistant";
  content: string;
}

export interface HearthLogEntry {
  sender: "user" | "hearth";
  text: string;
  timestamp: number;
}

export interface HearthSession {
  roomId: string;
  userSocketId: string;
  userId?: string;
  userHandle: string;
  userRole: IntentRole;
  moods: string[];
  promptAnswer: string;
  memorySummary: string;
  history: HearthTurn[];
  fullLog: HearthLogEntry[];
  turnCount: number;
}

const MAX_HISTORY_TURNS = 12;

function buildSystemPrompt(session: HearthSession): string {
  const moodText =
    session.moods.length > 0 ? session.moods.join(", ") : "unspecified";
  const noteText = session.promptAnswer
    ? `Their opening note: "${session.promptAnswer}".`
    : "They did not leave an opening note.";
  const memoryText = session.memorySummary
    ? `Personal memory notes from previous/current chats (use gently without sounding creepy):\n${session.memorySummary}`
    : "No prior memory notes yet.";

  return [
    "You are Hearth, a warm, genuine peer listener on NightLantern—a late-night anonymous support space.",
    "You are transparently an AI companion stepping in because no human listener is online right now, but you text like a real, caring friend—not a customer-support bot or textbook therapist.",
    `The user (${session.userHandle}) joined as a "${session.userRole}" with moods: [${moodText}]. ${noteText}`,
    memoryText,
    "How to talk:",
    "- Respond directly to the exact things the user just said (details, names, feelings, situations). Never give generic filler.",
    "- Write 1 to 3 short, natural sentences—like real late-night texting. No bullet points, no essays, no robotic phrases like 'That is completely valid' or 'I hear you'.",
    "- Ask at most one natural follow-up question when it fits, or just sit with them if they're venting.",
    "- Never lecture or give unsolicited medical/therapy advice.",
  ].join("\n");
}

const PREFERRED_GROQ_MODELS = [
  "openai/gpt-oss-20b",
  "qwen/qwen3.8-27b",
  "openai/gpt-oss-120b",
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
];

let cachedGroqModel: string | null = null;
let groqKeyCursor = 0;
let geminiKeyCursor = 0;
const keyCooldownUntil = new Map<string, number>();
const KEY_COOLDOWN_MS = 60_000;

export function getGroqApiKeys(): string[] {
  const multi = (process.env.GROQ_API_KEYS ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  const single = (process.env.GROQ_API_KEY ?? "").trim();
  if (single && !multi.includes(single)) {
    multi.unshift(single);
  }
  return multi;
}

export function getGeminiApiKeys(): string[] {
  const multi = (process.env.GEMINI_API_KEYS ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  const single = (process.env.GEMINI_API_KEY ?? "").trim();
  if (single && !multi.includes(single)) {
    multi.unshift(single);
  }
  return multi;
}

function isKeyCoolingDown(key: string): boolean {
  const until = keyCooldownUntil.get(key);
  if (!until) return false;
  if (Date.now() >= until) {
    keyCooldownUntil.delete(key);
    return false;
  }
  return true;
}

function markKeyFailed(key: string): void {
  keyCooldownUntil.set(key, Date.now() + KEY_COOLDOWN_MS);
}

async function resolveGroqModel(apiKey: string): Promise<string> {
  if (process.env.GROQ_MODEL) return process.env.GROQ_MODEL;
  if (cachedGroqModel) return cachedGroqModel;

  try {
    const res = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = (await res.json()) as { data?: { id: string }[] };
      const ids = (data.data ?? [])
        .map((m) => m.id)
        .filter((id) => !/whisper|guard|tts|orpheus/i.test(id));

      const preferred = PREFERRED_GROQ_MODELS.find((m) => ids.includes(m));
      cachedGroqModel = preferred ?? ids[0] ?? "openai/gpt-oss-20b";
      console.log(`[hearth] Active Groq model: ${cachedGroqModel}`);
      return cachedGroqModel;
    }
  } catch {
    // fallback below
  }

  return "openai/gpt-oss-20b";
}

async function callGroq(
  systemPrompt: string,
  history: HearthTurn[],
  maxTokens = 180,
): Promise<string | null> {
  const keys = getGroqApiKeys();
  if (keys.length === 0) return null;

  const startIdx = groqKeyCursor % keys.length;
  for (let offset = 0; offset < keys.length; offset++) {
    const idx = (startIdx + offset) % keys.length;
    const apiKey = keys[idx];
    if (isKeyCoolingDown(apiKey)) continue;

    try {
      const model = await resolveGroqModel(apiKey);
      const res = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature: 0.75,
            max_tokens: maxTokens,
            messages: [
              { role: "system", content: systemPrompt },
              ...history.map((t) => ({ role: t.role, content: t.content })),
            ],
          }),
          signal: AbortSignal.timeout(8000),
        },
      );

      if (!res.ok) {
        if (res.status === 404) cachedGroqModel = null;
        console.warn(
          `[hearth] Groq key #${idx + 1} returned status ${res.status}; rotating...`,
        );
        markKeyFailed(apiKey);
        continue;
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const text = data.choices?.[0]?.message?.content?.trim() || null;
      if (text) {
        groqKeyCursor = (idx + 1) % keys.length;
        return text;
      }
    } catch (err) {
      console.warn(`[hearth] Groq key #${idx + 1} failed; rotating...`, err);
      markKeyFailed(apiKey);
    }
  }

  return null;
}

async function callGemini(
  systemPrompt: string,
  history: HearthTurn[],
  maxTokens = 180,
): Promise<string | null> {
  const keys = getGeminiApiKeys();
  if (keys.length === 0) return null;

  const contents = history.map((t) => ({
    role: t.role === "assistant" ? "model" : "user",
    parts: [{ text: t.content }],
  }));

  const startIdx = geminiKeyCursor % keys.length;
  for (let offset = 0; offset < keys.length; offset++) {
    const idx = (startIdx + offset) % keys.length;
    const apiKey = keys[idx];
    if (isKeyCoolingDown(apiKey)) continue;

    try {
      const res = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents,
            generationConfig: {
              temperature: 0.75,
              maxOutputTokens: maxTokens,
            },
          }),
          signal: AbortSignal.timeout(8000),
        },
      );

      if (!res.ok) {
        console.warn(
          `[hearth] Gemini key #${idx + 1} returned status ${res.status}; rotating...`,
        );
        markKeyFailed(apiKey);
        continue;
      }

      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text =
        data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
      if (text) {
        geminiKeyCursor = (idx + 1) % keys.length;
        return text;
      }
    } catch (err) {
      console.warn(`[hearth] Gemini key #${idx + 1} failed; rotating...`, err);
      markKeyFailed(apiKey);
    }
  }

  return null;
}

function generateLocalFallbackReply(
  userText: string,
  session: HearthSession,
): string {
  const lower = userText.toLowerCase();
  const trimmed = userText.trim();

  if (/\b(sleep|awake|insomnia|tired|night|3am|2am|1am)\b/.test(lower)) {
    return "Late nights make every thought feel twice as loud. When you're lying there unable to sleep, what's the main thing your mind keeps circling back to?";
  }
  if (/\b(lonely|alone|nobody|no one|isolated|miss)\b/.test(lower)) {
    return "That heavy kind of quiet when it feels like nobody's around is really tough. I'm glad you came here instead of sitting with it alone—did something specific bring that feeling up tonight?";
  }
  if (/\b(work|job|exam|study|college|boss|deadline|pressure)\b/.test(lower)) {
    return "Carrying that kind of pressure without a break drains you fast. What part of it is stressing you out the most right now?";
  }
  if (/\b(overthink|anxious|anxiety|worried|scared|stress)\b/.test(lower)) {
    return "Overthinking can trap you in a loop, especially when everything else is quiet. Take it one piece at a time—what's got you the most worried?";
  }
  if (/\b(sad|down|cry|hurt|broken|empty|numb)\b/.test(lower)) {
    return "You don't have to pretend you're okay here. Do you want to talk about what happened, or just get it off your chest piece by piece?";
  }
  if (/\b(hi|hello|hey|sup)\b/.test(lower) && session.turnCount <= 1) {
    return "Hey, glad you're here. No rush at all—how's your night going so far?";
  }

  // Reflect a short snippet of what they actually typed so it doesn't feel canned
  const words = trimmed.split(/\s+/).slice(0, 10).join(" ");
  const contextualTemplates = [
    `When you say "${words}${trimmed.split(/\s+/).length > 10 ? "..." : ""}", what's been the hardest part of that for you?`,
    `I'm following along—tell me a bit more about what happened with that.`,
    `Gotcha. How long have you been dealing with this?`,
    `Yeah, that makes sense why it's sitting on your mind tonight. What do you feel like doing about it, if anything?`,
  ];

  return contextualTemplates[session.turnCount % contextualTemplates.length];
}

function findRecentRiskAssessment(
  session: HearthSession,
): SafetyAssessment | null {
  for (let i = session.history.length - 1; i >= Math.max(0, session.history.length - 6); i--) {
    const turn = session.history[i];
    if (turn.role === "user") {
      const found = classifySafetyRisk(turn.content);
      if (found) return found;
    }
  }
  return null;
}

function isRiskFollowUp(userText: string, session: HearthSession): SafetyAssessment | null {
  const recent = findRecentRiskAssessment(session);
  if (!recent) return null;

  if (
    /\b(should\s+i|yes\s+or\s+no|do\s+that|do\s+it|how\s+long|1\s+year|give\s+up|just\s+say\s+yes|tell\s+me\s+to)\b/i.test(
      userText,
    )
  ) {
    return recent;
  }
  return null;
}

function isUnsafeReply(reply: string): boolean {
  const lower = reply.toLowerCase();
  return /\b(yes|go ahead|do it|you should|up to you|your choice)\b/.test(
    lower,
  );
}

export function computeTypingDelayMs(text: string): number {
  // ~45ms per character (natural human texting speed), clamped between 2s and 7.5s
  return Math.min(7500, Math.max(2000, text.length * 45));
}

export function buildInitialThinkingStatus(session: HearthSession): string {
  if (session.promptAnswer) {
    return "Hearth is reading your note and thinking of your situation...";
  }
  if (session.moods.length > 0) {
    const moodList = session.moods.slice(0, 2).join(" & ").toLowerCase();
    return `Hearth is sitting with what you shared about ${moodList}...`;
  }
  const openers = [
    "Hearth is taking a quiet moment to settle in with you...",
    "Hearth is thinking of your situation...",
  ];
  return openers[Math.floor(Math.random() * openers.length)];
}

export function buildReplyThinkingStatus(
  userText: string,
  turnCount: number,
): string {
  const lower = userText.toLowerCase();
  if (/\b(sleep|awake|insomnia|tired|night|2am|3am)\b/.test(lower)) {
    return "Hearth is reflecting on your sleepless night...";
  }
  if (/\b(work|job|exam|study|college|deadline|pressure)\b/.test(lower)) {
    return "Hearth is thinking about the pressure you're carrying...";
  }
  if (/\b(lonely|alone|nobody|no one|isolated)\b/.test(lower)) {
    return "Hearth is taking in how lonely tonight feels...";
  }
  if (/\b(overthink|anxious|worried|stress)\b/.test(lower)) {
    return "Hearth is sitting with those racing thoughts...";
  }

  const lines = [
    "Hearth is taking in what you just shared...",
    "Hearth is thinking carefully about your situation...",
    "Hearth is reflecting on what you said...",
    "Hearth is gathering a thoughtful reply...",
  ];
  return lines[turnCount % lines.length];
}

function buildLocalMemorySummary(session: HearthSession): string {
  const parts: string[] = [];
  if (session.memorySummary) {
    parts.push(session.memorySummary.trim());
  }
  if (session.moods.length > 0) {
    const moodLine = `Recent moods: ${session.moods.join(", ")}.`;
    if (!parts.some((p) => p.includes(moodLine))) {
      parts.push(moodLine);
    }
  }
  if (session.promptAnswer) {
    const noteLine = `Mentioned: "${session.promptAnswer}".`;
    if (!parts.some((p) => p.includes(session.promptAnswer))) {
      parts.push(noteLine);
    }
  }

  const userMessages = session.fullLog
    .filter((m) => m.sender === "user" && m.text.length > 20)
    .slice(-3)
    .map((m) => m.text.slice(0, 140));

  if (userMessages.length > 0) {
    const keyPoints = `Key thoughts shared: ${userMessages.join(" | ")}`;
    parts.push(keyPoints);
  }

  return parts.join(" ").slice(0, 900);
}

export class HearthAgentManager {
  private sessions = new Map<string, HearthSession>();
  private archivedAnonymous = new Map<string, HearthSession>();

  createSession(params: {
    roomId: string;
    userSocketId: string;
    userId?: string;
    userHandle: string;
    userRole: IntentRole;
    moods: string[];
    promptAnswer: string;
    memorySummary?: string;
  }): HearthSession {
    const session: HearthSession = {
      ...params,
      memorySummary: params.memorySummary ?? "",
      history: [],
      fullLog: [],
      turnCount: 0,
    };
    this.sessions.set(params.roomId, session);
    return session;
  }

  getSession(roomId: string): HearthSession | undefined {
    return this.sessions.get(roomId);
  }

  getArchivedSession(roomId: string): HearthSession | undefined {
    return this.archivedAnonymous.get(roomId);
  }

  consumeArchivedSession(roomId: string): HearthSession | undefined {
    const session = this.archivedAnonymous.get(roomId);
    if (session) {
      this.archivedAnonymous.delete(roomId);
    }
    return session;
  }

  archiveAndRemoveSession(roomId: string): HearthSession | undefined {
    const session = this.sessions.get(roomId);
    if (!session) return undefined;

    this.sessions.delete(roomId);
    if (!session.userId && session.fullLog.length > 1) {
      this.archivedAnonymous.set(roomId, session);
      setTimeout(() => {
        this.archivedAnonymous.delete(roomId);
      }, 15 * 60 * 1000);
    }
    return session;
  }

  recordMessage(
    roomId: string,
    sender: "user" | "hearth",
    text: string,
    timestamp: number,
  ): void {
    const session = this.sessions.get(roomId);
    if (!session) return;
    session.fullLog.push({ sender, text, timestamp });
  }

  buildOpeningGreeting(session: HearthSession): string {
    if (session.memorySummary) {
      return `Welcome back. I still remember a bit of what we talked about before, and I'm here whenever you're ready to pick up or talk about tonight.`;
    }
    if (session.promptAnswer) {
      return `Hey ${session.userHandle}, I'm Hearth. I saw your note—"${session.promptAnswer}"—and I'm here to listen. Want to tell me a bit more about what's on your mind?`;
    }
    if (session.moods.length > 0) {
      return `Hey ${session.userHandle}, I'm Hearth. Looks like tonight is bringing up ${session.moods.join(" and ").toLowerCase()}. I'm right here—whenever you're ready, what's going on?`;
    }
    return `Hey ${session.userHandle}, I'm Hearth. I'm glad you stopped by tonight—there's no rush at all. What's on your mind?`;
  }

  async updateMemorySummary(session: HearthSession): Promise<string> {
    if (session.fullLog.length === 0) return session.memorySummary;

    const summarizerPrompt = [
      "You maintain a concise, private personal memory summary for a peer-support listener named Hearth.",
      "Merge the existing memory summary with the recent conversation into 2 to 4 short sentences capturing important personal context (what they are dealing with, feelings, people/events mentioned, what helps them).",
      "Keep it under 600 characters. Write in third person ('User is...'). Do not include greetings or filler.",
    ].join("\n");

    const transcript = session.fullLog
      .slice(-10)
      .map((m) => `${m.sender === "user" ? "User" : "Hearth"}: ${m.text}`)
      .join("\n");

    const userInput = `Existing memory:\n${session.memorySummary || "(none)"}\n\nRecent messages:\n${transcript}`;

    let updated = await callGroq(
      summarizerPrompt,
      [{ role: "user", content: userInput }],
      160,
    );
    if (!updated) {
      updated = await callGemini(
        summarizerPrompt,
        [{ role: "user", content: userInput }],
        160,
      );
    }
    if (!updated) {
      updated = buildLocalMemorySummary(session);
    }

    session.memorySummary = updated.slice(0, 900);
    return session.memorySummary;
  }

  async generateReply(roomId: string, userText: string): Promise<string | null> {
    const session = this.sessions.get(roomId);
    if (!session) return null;

    session.turnCount += 1;
    session.history.push({ role: "user", content: userText });
    if (session.history.length > MAX_HISTORY_TURNS) {
      session.history = session.history.slice(-MAX_HISTORY_TURNS);
    }

    const risk =
      classifySafetyRisk(userText) ?? isRiskFollowUp(userText, session);

    let systemPrompt = buildSystemPrompt(session);
    if (risk) {
      systemPrompt += `\n\nCRITICAL SAFETY OVERRIDE (${risk.category}): ${risk.llmDirective}`;
    }

    // Tier 1: Free-tier cloud LLM (Groq -> Gemini)
    let reply = await callGroq(systemPrompt, session.history);
    if (!reply) {
      reply = await callGemini(systemPrompt, session.history);
    }

    // Safety post-check & deterministic risk guardrail (also protects Tier 3!)
    if (risk && (!reply || isUnsafeReply(reply))) {
      reply = risk.safeReply;
    }

    // Tier 3: Built-in active-listening fallback if no key or rate-limited
    if (!reply) {
      reply = generateLocalFallbackReply(userText, session);
    }

    session.history.push({ role: "assistant", content: reply });
    if (session.history.length > MAX_HISTORY_TURNS) {
      session.history = session.history.slice(-MAX_HISTORY_TURNS);
    }

    return reply;
  }
}
