export type IntentRole = "talker" | "mutual" | "listener";

export interface RoleOption {
  id: IntentRole;
  title: string;
  subtitle: string;
  description: string;
  matchHint: string;
}

export interface QueueJoinPayload {
  role: IntentRole;
  moods: string[];
  promptAnswer: string;
}

export interface MatchPayload {
  roomId: string;
  myHandle: string;
  partnerHandle: string;
  partnerRole: IntentRole;
  sharedMoods: string[];
  partnerPrompt: string;
  isAiCompanion?: boolean;
  isFlexibleMatch?: boolean;
}

export interface HumanAvailablePayload {
  candidateRole: IntentRole;
  sharedMoods: string[];
}

export interface FeedbackItem {
  id: string;
  rating: string | null;
  category: string;
  message: string;
  pageContext: string;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  senderHandle: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}

export interface CrisisResource {
  name: string;
  contact: string;
  region: string;
}

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  memorySummary: string;
}

export interface SavedConversation {
  id: string;
  title: string;
  moods: string[];
  createdAt: number;
  updatedAt: number;
}

export interface SavedMessage {
  id: string;
  conversationId: string;
  sender: "user" | "hearth";
  text: string;
  timestamp: number;
}
