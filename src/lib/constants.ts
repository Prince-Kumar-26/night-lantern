import type { RoleOption } from "./types";

export const ROLE_OPTIONS: RoleOption[] = [
  {
    id: "talker",
    title: "Talker",
    subtitle: "I need to open up",
    description: "Get something off your chest or talk through what's keeping you awake.",
    matchHint: "Pairs with a Listener",
  },
  {
    id: "mutual",
    title: "Mutual",
    subtitle: "Let's keep each other company",
    description: "Both of us are awake or lonely and want a genuine, two-way conversation.",
    matchHint: "Pairs with another Mutual",
  },
  {
    id: "listener",
    title: "Listener",
    subtitle: "I'm here to listen",
    description: "Offer a calm, judgment-free ear to someone who needs to be heard tonight.",
    matchHint: "Pairs with a Talker",
  },
];

export const MOOD_TAGS: string[] = [
  "Can't Sleep",
  "Overthinking",
  "Exam Stress",
  "Hostel / Away from Home",
  "Need to Vent",
  "Just Company",
  "Work / Study Stress",
  "Relationship / Family",
  "Feeling Down",
  "Quiet Distraction",
];

export const CAMPUS_TOPIC_LINKS: { slug: string; label: string; mood: string }[] = [
  { slug: "exam-stress", label: "Exam Stress", mood: "Exam Stress" },
  {
    slug: "hostel-nights",
    label: "Hostel / Away from Home",
    mood: "Hostel / Away from Home",
  },
  { slug: "cant-sleep", label: "Can't Sleep", mood: "Can't Sleep" },
  { slug: "overthinking", label: "Overthinking", mood: "Overthinking" },
];

export const MAX_MOOD_SELECTION = 3;
export const MAX_PROMPT_LENGTH = 160;
export const MAX_MESSAGE_LENGTH = 1000;

export const ICEBREAKERS: string[] = [
  "What's one thing that's been sitting heavy on your mind tonight?",
  "Do you want to talk through what's bothering you, or just have a quiet distraction?",
  "What usually helps you unwind when you can't sleep?",
  "If tomorrow could go one notch better than today, what would happen?",
  "Is there something you wish someone had asked you today?",
];

const HANDLE_ADJECTIVES = [
  "Quiet",
  "Calm",
  "Gentle",
  "Soft",
  "Night",
  "Warm",
  "Still",
  "Kind",
  "Moonlit",
  "Starry",
];

const HANDLE_NOUNS = [
  "Owl",
  "Lantern",
  "River",
  "Breeze",
  "Harbor",
  "Pine",
  "Cloud",
  "Meadow",
  "Echo",
  "Horizon",
];

export function generateHandleSuggestions(count = 5): string[] {
  const results = new Set<string>();
  while (results.size < count) {
    const adj =
      HANDLE_ADJECTIVES[Math.floor(Math.random() * HANDLE_ADJECTIVES.length)];
    const noun = HANDLE_NOUNS[Math.floor(Math.random() * HANDLE_NOUNS.length)];
    const num = Math.floor(10 + Math.random() * 90);
    results.add(`${adj}${noun}-${num}`);
  }
  return Array.from(results);
}
