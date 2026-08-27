import React, { useState } from 'react';
import {
  CURATED_PROMPTS,
  PROMPT_CATEGORIES,
  PromptItem,
} from '../data/curatedPrompts';
import {
  X,
  Lightbulb,
  Sparkles,
  Search,
  Tag,
  ArrowRight,
  Loader2,
  Compass,
} from 'lucide-react';

interface PromptInspirationModalProps {
  onClose: () => void;
  onSelectPrompt: (promptText: string, suggestedTitle?: string) => void;
}

export const PromptInspirationModal: React.FC<PromptInspirationModalProps> = ({
  onClose,
  onSelectPrompt,
}) => {
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [aiPrompts, setAiPrompts] = useState<PromptItem[]>([]);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  const filteredCurated = CURATED_PROMPTS.filter((p) => {
    if (activeCategory !== 'all' && p.category !== activeCategory) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.prompt.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleGenerateAiPrompts = async () => {
    setIsGeneratingAi(true);
    try {
      const res = await fetch('/api/prompts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: activeCategory === 'all' ? 'growth' : activeCategory,
          currentMood: 'reflective',
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate AI prompts');
      }

      const generated: PromptItem[] = (data.prompts || []).map((p: any, idx: number) => ({
        id: `ai-${Date.now()}-${idx}`,
        category: activeCategory,
        categoryLabel: 'Gemini AI Suggested',
        title: p.title || 'Dynamic Prompt',
        prompt: p.prompt || '',
        tags: Array.isArray(p.tags) ? p.tags : ['ai-generated', 'reflection'],
      }));

      setAiPrompts(generated);
    } catch (err: any) {
      alert(`AI Prompt generation failed: ${err.message}`);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div
        id="prompt-inspiration-modal"
        className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh] animate-in fade-in zoom-in-95"
      >
        {/* Top Header */}
        <div className="px-6 py-5 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-xs">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Reflection Prompt Deck
              </h2>
              <p className="text-xs text-slate-500">
                Choose a contemplative question or generate fresh AI introspective prompts.
              </p>
            </div>
          </div>

          <button
            id="prompt-modal-close-btn"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Filter Pills & Search */}
        <div className="p-4 sm:px-6 bg-white border-b border-slate-100 space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search prompts by theme or keyword..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
              />
            </div>

            <button
              id="ai-generate-prompts-btn"
              onClick={handleGenerateAiPrompts}
              disabled={isGeneratingAi}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors"
            >
              {isGeneratingAi ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              )}
              <span>Generate AI Prompts</span>
            </button>
          </div>

          {/* Categories */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {PROMPT_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1 rounded-lg text-xs font-medium border whitespace-nowrap transition-all ${
                  activeCategory === cat.id
                    ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Prompts list */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4 bg-slate-50/50">
          {/* Newly Generated AI Prompts */}
          {aiPrompts.length > 0 && (
            <div className="space-y-3 mb-5">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-900 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Gemini AI Generated Prompts</span>
              </div>
              {aiPrompts.map((item) => (
                <div
                  key={item.id}
                  className="bg-gradient-to-r from-indigo-50/90 to-purple-50/70 border border-indigo-200/90 rounded-2xl p-4 shadow-xs hover:border-indigo-400 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-indigo-950">{item.title}</h4>
                    <p className="text-xs text-indigo-900 leading-relaxed italic">"{item.prompt}"</p>
                  </div>
                  <button
                    onClick={() => {
                      onSelectPrompt(item.prompt, item.title);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs shrink-0"
                  >
                    <span>Use Prompt</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Curated list */}
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Curated Mindful Inquiries
            </div>

            {filteredCurated.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs hover:shadow-xs hover:border-slate-300 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-semibold uppercase">
                      {item.categoryLabel}
                    </span>
                    <h4 className="text-sm font-bold text-slate-900">{item.title}</h4>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed italic">
                    "{item.prompt}"
                  </p>
                  <div className="flex items-center gap-1 pt-1">
                    {item.tags.map((t) => (
                      <span key={t} className="text-[10px] text-slate-400">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => {
                    onSelectPrompt(item.prompt, item.title);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs shrink-0 active:scale-95 transition-all"
                >
                  <span>Use Prompt</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
