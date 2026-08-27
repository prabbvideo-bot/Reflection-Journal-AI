export type MoodType =
  | 'peaceful'
  | 'grateful'
  | 'inspired'
  | 'joyful'
  | 'reflective'
  | 'anxious'
  | 'fatigued'
  | 'frustrated'
  | 'grief'
  | 'energized';

export interface MoodConfig {
  label: string;
  emoji: string;
  color: string;
  bgLight: string;
  borderLight: string;
}

export const MOOD_DICTIONARY: Record<MoodType, MoodConfig> = {
  peaceful: { label: 'Peaceful', emoji: '🌿', color: 'text-emerald-700', bgLight: 'bg-emerald-50', borderLight: 'border-emerald-200' },
  grateful: { label: 'Grateful', emoji: '✨', color: 'text-amber-700', bgLight: 'bg-amber-50', borderLight: 'border-amber-200' },
  inspired: { label: 'Inspired', emoji: '💡', color: 'text-purple-700', bgLight: 'bg-purple-50', borderLight: 'border-purple-200' },
  joyful: { label: 'Joyful', emoji: '☀️', color: 'text-yellow-700', bgLight: 'bg-yellow-50', borderLight: 'border-yellow-200' },
  reflective: { label: 'Reflective', emoji: '🌊', color: 'text-sky-700', bgLight: 'bg-sky-50', borderLight: 'border-sky-200' },
  anxious: { label: 'Anxious', emoji: '🌪️', color: 'text-rose-700', bgLight: 'bg-rose-50', borderLight: 'border-rose-200' },
  fatigued: { label: 'Fatigued', emoji: '🌙', color: 'text-slate-700', bgLight: 'bg-slate-100', borderLight: 'border-slate-300' },
  frustrated: { label: 'Frustrated', emoji: '⚡', color: 'text-orange-700', bgLight: 'bg-orange-50', borderLight: 'border-orange-200' },
  grief: { label: 'Grief/Loss', emoji: '🌧️', color: 'text-indigo-700', bgLight: 'bg-indigo-50', borderLight: 'border-indigo-200' },
  energized: { label: 'Energized', emoji: '🔥', color: 'text-red-700', bgLight: 'bg-red-50', borderLight: 'border-red-200' },
};

export interface AIInsights {
  summary: string;
  sentiment: string;
  sentimentScore: number; // -1 to 1
  keyThemes: string[];
  coachingQuestion: string;
  reframingPerspective: string;
  growthOpportunities: string[];
  gratitudeSpotlight: string;
  actionSteps: string[];
  suggestedTags: string[];
  generatedAt?: string;
  modelUsed?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  content: string;
  mood: MoodType;
  energyLevel: number; // 1 - 5
  tags: string[];
  promptUsed?: string;
  aiInsights?: AIInsights | null;
  aiConversation?: ChatMessage[];
  isFavorite: boolean;
  isPinned: boolean;
  createdAt: string; // ISO 8601 string
  updatedAt: string; // ISO 8601 string
}

export interface UserSettings {
  streakCount: number;
  lastEntryDate: string;
  customPrompts: string[];
  preferredVoiceLanguage?: string;
}

export interface DigestReport {
  timeframe: 'week' | 'month';
  periodTitle: string;
  dominantMoods: string[];
  emotionalArcSummary: string;
  breakthroughInsights: string[];
  gratitudeHighlights: string[];
  recommendedFocus: string;
  entryCount: number;
  generatedAt: string;
}

export type ViewMode = 'journal' | 'analytics' | 'prompts' | 'digest';
