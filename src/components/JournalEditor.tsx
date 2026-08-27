import React, { useState, useEffect, useRef } from 'react';
import {
  JournalEntry,
  MoodType,
  MOOD_DICTIONARY,
  AIInsights,
} from '../types';
import {
  Sparkles,
  Save,
  X,
  Tag,
  Zap,
  Lightbulb,
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  HelpCircle,
} from 'lucide-react';
import { VoiceDictationButton } from './VoiceDictationButton';

interface JournalEditorProps {
  initialEntry?: Partial<JournalEntry> | null;
  onSave: (entryData: Omit<JournalEntry, 'id' | 'userId'>, shouldAnalyzeWithAI: boolean) => Promise<void>;
  onCancel: () => void;
  onOpenPromptPicker: () => void;
  isSaving: boolean;
}

export const JournalEditor: React.FC<JournalEditorProps> = ({
  initialEntry,
  onSave,
  onCancel,
  onOpenPromptPicker,
  isSaving,
}) => {
  const [title, setTitle] = useState(initialEntry?.title || '');
  const [content, setContent] = useState(initialEntry?.content || '');
  const [mood, setMood] = useState<MoodType>(initialEntry?.mood || 'reflective');
  const [energyLevel, setEnergyLevel] = useState<number>(initialEntry?.energyLevel ?? 3);
  const [tags, setTags] = useState<string[]>(initialEntry?.tags || ['reflection']);
  const [tagInput, setTagInput] = useState('');
  const [promptUsed, setPromptUsed] = useState(initialEntry?.promptUsed || '');
  const [requestAiAnalysis, setRequestAiAnalysis] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Restore draft from localStorage if creating a new entry and empty
  useEffect(() => {
    if (!initialEntry?.id) {
      const savedDraft = localStorage.getItem('aura_journal_draft');
      if (savedDraft) {
        try {
          const parsed = JSON.parse(savedDraft);
          if (!title && parsed.title) setTitle(parsed.title);
          if (!content && parsed.content) setContent(parsed.content);
          if (parsed.mood) setMood(parsed.mood);
          if (parsed.tags) setTags(parsed.tags);
          if (parsed.promptUsed) setPromptUsed(parsed.promptUsed);
        } catch (e) {
          // ignore corrupted draft
        }
      }
    }
  }, []);

  // Save draft periodically
  useEffect(() => {
    if (!initialEntry?.id && (title || content)) {
      const draft = { title, content, mood, energyLevel, tags, promptUsed };
      localStorage.setItem('aura_journal_draft', JSON.stringify(draft));
    }
  }, [title, content, mood, energyLevel, tags, promptUsed, initialEntry?.id]);

  // If prompt was passed via initialEntry (e.g. from prompt inspiration)
  useEffect(() => {
    if (initialEntry?.promptUsed && initialEntry.promptUsed !== promptUsed) {
      setPromptUsed(initialEntry.promptUsed);
    }
    if (initialEntry?.title && !title) {
      setTitle(initialEntry.title);
    }
  }, [initialEntry]);

  // Tag management
  const handleAddTag = (e?: React.KeyboardEvent | React.MouseEvent) => {
    if (e && 'key' in e && e.key !== 'Enter' && e.key !== ',') return;
    if (e && 'preventDefault' in e) e.preventDefault();

    const cleanTag = tagInput.trim().toLowerCase().replace(/^[#,\s]+/, '');
    if (cleanTag && !tags.includes(cleanTag)) {
      setTags([...tags, cleanTag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleVoiceTranscript = (text: string) => {
    setContent((prev) => (prev ? `${prev} ${text}` : text));
    if (textareaRef.current) {
      textareaRef.current.focus();
    }
  };

  const calculateWordCount = () => {
    if (!content.trim()) return 0;
    return content.trim().split(/\s+/).length;
  };

  const calculateReadTime = () => {
    const words = calculateWordCount();
    const minutes = Math.max(1, Math.ceil(words / 200));
    return `${minutes} min read`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!content.trim()) {
      setErrorMsg('Please write your reflection content before saving.');
      return;
    }

    try {
      const finalTitle = title.trim() || `Reflection on ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
      
      const entryPayload: Omit<JournalEntry, 'id' | 'userId'> = {
        title: finalTitle,
        content: content.trim(),
        mood,
        energyLevel,
        tags: tags.length > 0 ? tags : ['mindfulness'],
        promptUsed: promptUsed || undefined,
        aiInsights: initialEntry?.aiInsights || null,
        aiConversation: initialEntry?.aiConversation || [],
        isFavorite: initialEntry?.isFavorite ?? false,
        isPinned: initialEntry?.isPinned ?? false,
        createdAt: initialEntry?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await onSave(entryPayload, requestAiAnalysis);

      // Clear draft on successful save
      if (!initialEntry?.id) {
        localStorage.removeItem('aura_journal_draft');
      }
    } catch (err: any) {
      console.error('Save failed:', err);
      setErrorMsg(err.message || 'Could not save reflection. Please verify your connection.');
    }
  };

  const commonSuggestedTags = ['gratitude', 'career', 'mindfulness', 'clarity', 'relationships', 'growth', 'anxiety', 'calm'];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-7 transition-all">
      {/* Header bar */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            {initialEntry?.id ? 'Edit Reflection' : 'New Mindful Reflection'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Capture thoughts authentically. Gemini AI will offer compassionate cognitive reframing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="editor-prompt-picker-btn"
            type="button"
            onClick={onOpenPromptPicker}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-semibold transition-colors"
          >
            <Lightbulb className="w-3.5 h-3.5 text-indigo-600" />
            <span>Prompt Ideas</span>
          </button>

          <button
            id="editor-close-btn"
            type="button"
            onClick={onCancel}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            title="Cancel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Active prompt banner if selected */}
      {promptUsed && (
        <div className="mt-4 p-3.5 bg-indigo-50/70 border border-indigo-200/80 rounded-xl flex items-start justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <span className="p-1 bg-indigo-100 text-indigo-700 rounded-md mt-0.5">
              <Lightbulb className="w-3.5 h-3.5" />
            </span>
            <div>
              <span className="font-semibold text-indigo-950 block">Inspiration Prompt:</span>
              <p className="text-indigo-900 mt-0.5 italic leading-relaxed">{promptUsed}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPromptUsed('')}
            className="text-indigo-400 hover:text-indigo-700 p-1"
            title="Remove prompt"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Error banner if save failed */}
      {errorMsg && (
        <div className="mt-4 p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-xs text-rose-700">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span className="flex-1">{errorMsg}</span>
          <button
            onClick={() => setErrorMsg(null)}
            className="text-rose-500 hover:text-rose-800 font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-5">
        {/* Title Input */}
        <div>
          <label htmlFor="entry-title-input" className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
            Reflection Title (Optional)
          </label>
          <input
            id="entry-title-input"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Finding Grounding Amid the Chaos, Morning Gratitude..."
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white transition-all placeholder:text-slate-400"
            maxLength={150}
          />
        </div>

        {/* Mood Selector Grid */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Current Emotional State
            </label>
            <span className="text-xs text-slate-500">
              Selected: <strong className="text-slate-800 capitalize">{MOOD_DICTIONARY[mood].label}</strong> {MOOD_DICTIONARY[mood].emoji}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {(Object.keys(MOOD_DICTIONARY) as MoodType[]).map((mKey) => {
              const item = MOOD_DICTIONARY[mKey];
              const isSelected = mood === mKey;
              return (
                <button
                  key={mKey}
                  type="button"
                  id={`mood-select-${mKey}`}
                  onClick={() => setMood(mKey)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
                    isSelected
                      ? `${item.bgLight} ${item.borderLight} ${item.color} ring-2 ring-slate-900/10 shadow-xs font-bold`
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'
                  }`}
                >
                  <span className="text-base">{item.emoji}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Energy Level (1-5) */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>Energy Vitality Level: {energyLevel} / 5</span>
            </label>
            <span className="text-xs text-slate-400">
              {energyLevel <= 2 ? 'Low / Depleted' : energyLevel === 3 ? 'Balanced' : 'High / Vibrant'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((lvl) => (
              <button
                key={lvl}
                type="button"
                id={`energy-level-${lvl}`}
                onClick={() => setEnergyLevel(lvl)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all border ${
                  energyLevel >= lvl
                    ? 'bg-amber-100 border-amber-300 text-amber-900 shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100'
                }`}
              >
                ⚡ {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Content Textarea */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="entry-content-textarea" className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Reflection Journal Body
            </label>
            <div className="flex items-center gap-2">
              <VoiceDictationButton onTranscript={handleVoiceTranscript} />
              <span className="text-[11px] text-slate-400">
                {calculateWordCount()} words • {calculateReadTime()}
              </span>
            </div>
          </div>

          <textarea
            id="entry-content-textarea"
            ref={textareaRef}
            rows={8}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write freely and honestly without editing yourself. What happened today? What feelings are surfacing? What did you discover?"
            className="w-full px-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white transition-all placeholder:text-slate-400 font-normal resize-y min-h-[180px]"
            required
          />
        </div>

        {/* Tags Section */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
            Tags &amp; Themes
          </label>
          <div className="flex flex-wrap items-center gap-1.5 p-2 bg-slate-50 border border-slate-200 rounded-xl">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-700 shadow-2xs"
              >
                <Tag className="w-3 h-3 text-slate-400" />
                <span>#{tag}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="text-slate-400 hover:text-rose-600 ml-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}

            <input
              id="entry-tag-input"
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
              placeholder={tags.length === 0 ? "Type tag & press enter..." : "+ tag..."}
              className="bg-transparent text-xs text-slate-800 placeholder:text-slate-400 outline-none px-2 py-1 min-w-[100px] flex-1"
            />
          </div>

          {/* Quick tag suggestions */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
            <span>Quick add:</span>
            {commonSuggestedTags
              .filter((t) => !tags.includes(t))
              .slice(0, 5)
              .map((suggested) => (
                <button
                  key={suggested}
                  type="button"
                  onClick={() => setTags([...tags, suggested])}
                  className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-md border border-slate-200 transition-colors"
                >
                  +{suggested}
                </button>
              ))}
          </div>
        </div>

        {/* AI Analysis Option */}
        <div className="p-4 bg-gradient-to-r from-indigo-50/70 via-purple-50/50 to-slate-50 border border-indigo-100 rounded-2xl flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-indigo-600 text-white rounded-xl shadow-xs mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="font-semibold text-slate-900 text-sm block">
                Generate Deep Socratic AI Insights
              </span>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Gemini AI will synthesize your narrative, suggest compassionate cognitive reframing, and propose reflective coaching questions.
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0">
            <input
              id="ai-analysis-checkbox"
              type="checkbox"
              checked={requestAiAnalysis}
              onChange={(e) => setRequestAiAnalysis(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
          </label>
        </div>

        {/* Action Controls */}
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            id="editor-cancel-bottom-btn"
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-colors"
          >
            Cancel
          </button>

          <div className="w-full sm:w-auto flex items-center gap-2">
            <button
              id="editor-save-btn"
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-md transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-300" />
                  <span>{requestAiAnalysis ? 'Synthesizing with Gemini...' : 'Saving to Vault...'}</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{initialEntry?.id ? 'Update Reflection' : 'Save Reflection'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
