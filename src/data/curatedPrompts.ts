export interface PromptItem {
  id: string;
  category: string;
  categoryLabel: string;
  title: string;
  prompt: string;
  tags: string[];
}

export const PROMPT_CATEGORIES = [
  { id: 'all', label: 'All Themes' },
  { id: 'gratitude', label: 'Gratitude & Joy' },
  { id: 'reframing', label: 'Cognitive Reframing' },
  { id: 'stoic', label: 'Stoic Evening Review' },
  { id: 'career', label: 'Ambition & Clarity' },
  { id: 'relationships', label: 'Empathy & Connection' },
  { id: 'growth', label: 'Mindset & Learning' },
  { id: 'calm', label: 'Stress & Grounding' },
];

export const CURATED_PROMPTS: PromptItem[] = [
  {
    id: 'grat-1',
    category: 'gratitude',
    categoryLabel: 'Gratitude & Joy',
    title: 'Micro-Moments of Beauty',
    prompt: 'What was an ordinary, quiet moment today that made you feel peaceful or appreciative? What sensory details do you remember?',
    tags: ['gratitude', 'mindfulness', 'peace'],
  },
  {
    id: 'grat-2',
    category: 'gratitude',
    categoryLabel: 'Gratitude & Joy',
    title: 'Unsung Support',
    prompt: 'Who supported you directly or indirectly recently? How did their action positively influence your state of mind?',
    tags: ['gratitude', 'relationships'],
  },
  {
    id: 'reframe-1',
    category: 'reframing',
    categoryLabel: 'Cognitive Reframing',
    title: 'The Hidden Lesson in Tension',
    prompt: 'Think of a situation today that caused frustration or anxiety. If you viewed this moment as a deliberate test designed to sharpen your patience or wisdom, what is it teaching you?',
    tags: ['reframing', 'resilience', 'wisdom'],
  },
  {
    id: 'reframe-2',
    category: 'reframing',
    categoryLabel: 'Cognitive Reframing',
    title: 'Self-Compassion Compass',
    prompt: 'What is something you were harsh on yourself about today? What would you say to your dearest friend if they made the exact same mistake?',
    tags: ['compassion', 'growth'],
  },
  {
    id: 'stoic-1',
    category: 'stoic',
    categoryLabel: 'Stoic Evening Review',
    title: 'Circle of Control Audit',
    prompt: 'What drained your energy today that was entirely outside of your control? What is one actionable thing that was fully inside your control that you can focus on tomorrow?',
    tags: ['stoicism', 'clarity', 'energy'],
  },
  {
    id: 'stoic-2',
    category: 'stoic',
    categoryLabel: 'Stoic Evening Review',
    title: 'Virtue & Response',
    prompt: 'Where did you uphold your core values today, and where did impulse or fatigue take over? How will you adjust your environment or mindset tomorrow?',
    tags: ['stoicism', 'evening-review', 'values'],
  },
  {
    id: 'career-1',
    category: 'career',
    categoryLabel: 'Ambition & Clarity',
    title: 'Deep Work & Purpose Alignment',
    prompt: 'Did today’s tasks bring you closer to what truly matters in your craft or mission? What is one low-value distraction you can eliminate or decline?',
    tags: ['career', 'focus', 'purpose'],
  },
  {
    id: 'career-2',
    category: 'career',
    categoryLabel: 'Ambition & Clarity',
    title: 'Celebrating Small Wins',
    prompt: 'What was a quiet accomplishment or breakthrough you achieved today that went uncelebrated? Why does it matter to your growth?',
    tags: ['career', 'wins', 'confidence'],
  },
  {
    id: 'relationships-1',
    category: 'relationships',
    categoryLabel: 'Empathy & Connection',
    title: 'Curiosity Over Assumption',
    prompt: 'Was there an interaction where you made assumptions about someone’s intentions? How might seeing their perspective with radical generosity change how you feel?',
    tags: ['empathy', 'communication'],
  },
  {
    id: 'calm-1',
    category: 'calm',
    categoryLabel: 'Stress & Grounding',
    title: 'Emotional Weather Report',
    prompt: 'If your mind and body were weather patterns right now, what would they look like? Without trying to fix it, describe the sensations and thoughts present.',
    tags: ['grounding', 'body-awareness', 'calm'],
  },
  {
    id: 'growth-1',
    category: 'growth',
    categoryLabel: 'Mindset & Learning',
    title: 'Curiosity in Uncertainty',
    prompt: 'What is an unanswered question or unknown challenge you are currently navigating? How can you replace worry with curious experimentation?',
    tags: ['growth', 'learning', 'curiosity'],
  },
];
