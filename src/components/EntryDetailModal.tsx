import React, { useState, useRef, useEffect } from 'react';
import {
  JournalEntry,
  MOOD_DICTIONARY,
  ChatMessage,
  AIInsights,
} from '../types';
import {
  X,
  Sparkles,
  Calendar,
  Zap,
  Tag,
  Star,
  Pin,
  Edit3,
  Trash2,
  Download,
  Copy,
  Check,
  Send,
  MessageSquare,
  HelpCircle,
  TrendingUp,
  Heart,
  Compass,
  ArrowRight,
  Loader2,
  Share2,
} from 'lucide-react';

interface EntryDetailModalProps {
  entry: JournalEntry | null;
  onClose: () => void;
  onEdit: (entry: JournalEntry) => void;
  onDelete: (entryId: string) => void;
  onToggleFavorite: (entryId: string, isFavorite: boolean) => void;
  onTogglePin: (entryId: string, isPinned: boolean) => void;
  onUpdateEntryAi: (entryId: string, insights: AIInsights, conversation: ChatMessage[]) => Promise<void>;
}

export const EntryDetailModal: React.FC<EntryDetailModalProps> = ({
  entry,
  onClose,
  onEdit,
  onDelete,
  onToggleFavorite,
  onTogglePin,
  onUpdateEntryAi,
}) => {
  if (!entry) return null;

  const [activeTab, setActiveTab] = useState<'reflection' | 'insights' | 'dialogue'>('reflection');
  const [copied, setCopied] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  // Chat / Dialogue states
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(entry.aiConversation || []);
  const [chatInput, setChatInput] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  // Sync internal conversation state if entry changes
  useEffect(() => {
    setChatMessages(entry.aiConversation || []);
  }, [entry.id, entry.aiConversation]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (activeTab === 'dialogue' && chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, activeTab]);

  const moodConfig = MOOD_DICTIONARY[entry.mood] || MOOD_DICTIONARY.reflective;

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return 'Recent';
    }
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  // Generate / Regenerate AI Insights
  const handleGenerateInsights = async () => {
    setIsGeneratingAi(true);
    try {
      const res = await fetch('/api/reflect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: entry.title,
          content: entry.content,
          mood: entry.mood,
          energyLevel: entry.energyLevel,
          tags: entry.tags,
          promptUsed: entry.promptUsed,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate AI insights');
      }

      await onUpdateEntryAi(entry.id, data.insights, chatMessages);
      setActiveTab('insights');
    } catch (err: any) {
      alert(`AI Reflection generation failed: ${err.message}`);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  // Handle Send Chat in Socratic Dialogue
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isSendingChat) return;

    const userText = chatInput.trim();
    setChatInput('');

    const newUserMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: userText,
      timestamp: new Date().toISOString(),
    };

    const updatedList = [...chatMessages, newUserMsg];
    setChatMessages(updatedList);
    setIsSendingChat(true);

    try {
      const res = await fetch('/api/journal/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entryTitle: entry.title,
          entryContent: entry.content,
          entryMood: entry.mood,
          messages: updatedList,
          currentMessage: userText,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to get mentor response');
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        timestamp: new Date().toISOString(),
      };

      const finalMessages = [...updatedList, assistantMsg];
      setChatMessages(finalMessages);

      // Persist conversation directly to Firestore
      if (entry.aiInsights) {
        await onUpdateEntryAi(entry.id, entry.aiInsights, finalMessages);
      }
    } catch (err: any) {
      alert(`Dialogue error: ${err.message}`);
    } finally {
      setIsSendingChat(false);
    }
  };

  // Export as Markdown
  const handleExportMarkdown = () => {
    const md = `# ${entry.title || 'Journal Reflection'}
*Date: ${formatDate(entry.createdAt)} at ${formatTime(entry.createdAt)}*
*Mood: ${moodConfig.label} ${moodConfig.emoji} | Energy: ${entry.energyLevel || 3}/5*
*Tags: ${entry.tags?.join(', ') || 'None'}*
${entry.promptUsed ? `\n> **Prompt:** ${entry.promptUsed}\n` : ''}

## Reflection Content
${entry.content}

${
  entry.aiInsights
    ? `## AI Socratic Insights
**Executive Summary:** ${entry.aiInsights.summary}
**Emotional Tone:** ${entry.aiInsights.sentiment}
**Coaching Question:** ${entry.aiInsights.coachingQuestion}
**Cognitive Reframing:** ${entry.aiInsights.reframingPerspective}
**Gratitude Spotlight:** ${entry.aiInsights.gratitudeSpotlight}
**Action Steps:**
${entry.aiInsights.actionSteps?.map((s) => `- ${s}`).join('\n') || 'None'}
`
    : ''
}
`;

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reflection-${entry.id}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Copy to clipboard
  const handleCopy = () => {
    navigator.clipboard.writeText(`${entry.title}\n\n${entry.content}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div
        id="entry-detail-modal"
        className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95"
      >
        {/* Top Header */}
        <div className="px-6 py-4 bg-slate-50/90 border-b border-slate-200 flex items-center justify-between gap-3">
          {/* Mood & Metadata */}
          <div className="flex items-center flex-wrap gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold border ${moodConfig.bgLight} ${moodConfig.borderLight} ${moodConfig.color}`}
            >
              <span>{moodConfig.emoji}</span>
              <span>{moodConfig.label}</span>
            </span>

            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>Energy: {entry.energyLevel || 3}/5</span>
            </span>

            <span className="text-xs text-slate-400 hidden sm:inline">•</span>
            <span className="text-xs text-slate-500 hidden sm:inline">{formatDate(entry.createdAt)}</span>
          </div>

          {/* Quick Actions & Close */}
          <div className="flex items-center gap-1.5">
            <button
              id="detail-pin-btn"
              type="button"
              onClick={() => onTogglePin(entry.id, !entry.isPinned)}
              className={`p-2 rounded-xl transition-colors ${
                entry.isPinned
                  ? 'bg-indigo-100 text-indigo-700 border border-indigo-300'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-200/60'
              }`}
              title={entry.isPinned ? 'Unpin' : 'Pin to top'}
            >
              <Pin className={`w-4 h-4 ${entry.isPinned ? 'fill-indigo-600' : ''}`} />
            </button>

            <button
              id="detail-favorite-btn"
              type="button"
              onClick={() => onToggleFavorite(entry.id, !entry.isFavorite)}
              className={`p-2 rounded-xl transition-colors ${
                entry.isFavorite
                  ? 'bg-amber-100 text-amber-700 border border-amber-300'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-slate-200/60'
              }`}
              title={entry.isFavorite ? 'Remove favorite' : 'Add to favorites'}
            >
              <Star className={`w-4 h-4 ${entry.isFavorite ? 'fill-amber-500' : ''}`} />
            </button>

            <button
              id="detail-edit-btn"
              type="button"
              onClick={() => {
                onClose();
                onEdit(entry);
              }}
              className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 rounded-xl transition-colors"
              title="Edit Reflection"
            >
              <Edit3 className="w-4 h-4" />
            </button>

            <button
              id="detail-delete-btn"
              type="button"
              onClick={() => {
                if (confirm('Are you sure you want to delete this reflection?')) {
                  onDelete(entry.id);
                  onClose();
                }
              }}
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
              title="Delete Reflection"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            <button
              id="detail-close-btn"
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors ml-1"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs (Reflection / AI Insights / Socratic Companion) */}
        <div className="px-6 bg-slate-50/50 border-b border-slate-200 flex items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-2">
            <button
              id="detail-tab-reflection"
              onClick={() => setActiveTab('reflection')}
              className={`py-3 px-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-all ${
                activeTab === 'reflection'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              Reflection Body
            </button>

            <button
              id="detail-tab-insights"
              onClick={() => setActiveTab('insights')}
              className={`py-3 px-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-all inline-flex items-center gap-1.5 ${
                activeTab === 'insights'
                  ? 'border-indigo-600 text-indigo-700'
                  : 'border-transparent text-slate-500 hover:text-indigo-600'
              }`}
            >
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>AI Insights</span>
              {entry.aiInsights && (
                <span className="w-2 h-2 rounded-full bg-indigo-600 inline-block"></span>
              )}
            </button>

            <button
              id="detail-tab-dialogue"
              onClick={() => setActiveTab('dialogue')}
              className={`py-3 px-3.5 text-xs sm:text-sm font-semibold border-b-2 transition-all inline-flex items-center gap-1.5 ${
                activeTab === 'dialogue'
                  ? 'border-purple-600 text-purple-700'
                  : 'border-transparent text-slate-500 hover:text-purple-600'
              }`}
            >
              <MessageSquare className="w-4 h-4 text-purple-600" />
              <span>Socratic Companion</span>
              {chatMessages.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-100 text-purple-800 font-bold">
                  {chatMessages.length}
                </span>
              )}
            </button>
          </div>

          {/* Export utility buttons */}
          <div className="flex items-center gap-2 py-2">
            <button
              id="detail-copy-btn"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/60 rounded-lg transition-colors border border-slate-200"
              title="Copy to clipboard"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              id="detail-export-md-btn"
              onClick={handleExportMarkdown}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/60 rounded-lg transition-colors border border-slate-200"
              title="Export as Markdown"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export .md</span>
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto flex-1 bg-white">
          {/* TAB 1: REFLECTION CONTENT */}
          {activeTab === 'reflection' && (
            <div className="space-y-6 max-w-3xl mx-auto">
              {/* Title & prompt */}
              <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">
                  {entry.title || 'Untitled Reflection'}
                </h1>

                {entry.promptUsed && (
                  <div className="p-3.5 bg-indigo-50/70 border border-indigo-200/80 rounded-2xl flex items-start gap-2.5 text-xs text-indigo-950 mb-4">
                    <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold text-indigo-900 block">Prompt:</span>
                      <p className="italic mt-0.5">{entry.promptUsed}</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Reflection Main Text */}
              <div className="prose prose-slate max-w-none text-slate-800 text-sm sm:text-base leading-relaxed whitespace-pre-wrap font-normal">
                {entry.content}
              </div>

              {/* Tags & Time info */}
              <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {entry.tags?.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-medium"
                    >
                      <Tag className="w-3 h-3 text-slate-400" />
                      <span>#{tag}</span>
                    </span>
                  ))}
                </div>

                <div className="text-xs text-slate-400">
                  Recorded on {formatDate(entry.createdAt)} at {formatTime(entry.createdAt)}
                </div>
              </div>

              {/* AI Teaser / Callout if not analyzed yet */}
              {!entry.aiInsights && (
                <div className="p-5 bg-gradient-to-r from-indigo-50 via-purple-50 to-slate-50 border border-indigo-100 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="p-2.5 bg-indigo-600 text-white rounded-xl shadow-xs">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Uncover Socratic AI Insights</h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Receive cognitive reframing, coaching questions, emotional sentiment analysis, and gratitude highlights.
                      </p>
                    </div>
                  </div>

                  <button
                    id="trigger-ai-insights-btn"
                    onClick={handleGenerateInsights}
                    disabled={isGeneratingAi}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all whitespace-nowrap"
                  >
                    {isGeneratingAi ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Analyzing...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Analyze with Gemini</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: AI INSIGHTS */}
          {activeTab === 'insights' && (
            <div className="space-y-6 max-w-3xl mx-auto">
              {!entry.aiInsights ? (
                <div className="text-center py-12">
                  <Sparkles className="w-10 h-10 text-indigo-500 mx-auto mb-3 animate-pulse" />
                  <h3 className="text-base font-bold text-slate-900">No AI insights generated yet</h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-5">
                    Click below to have Gemini analyze this reflection for emotional themes and coaching perspective.
                  </p>
                  <button
                    onClick={handleGenerateInsights}
                    disabled={isGeneratingAi}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
                  >
                    {isGeneratingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    <span>Generate AI Insights</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Executive Summary Card */}
                  <div className="p-5 bg-gradient-to-br from-indigo-50/90 to-purple-50/60 rounded-2xl border border-indigo-100 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 text-indigo-950 font-bold text-sm">
                        <Sparkles className="w-4 h-4 text-indigo-600" />
                        <span>Executive Emotional Synthesis</span>
                      </div>
                      <span className="text-[11px] px-2.5 py-0.5 bg-white border border-indigo-200 text-indigo-800 rounded-full font-semibold">
                        Tone: {entry.aiInsights.sentiment}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {entry.aiInsights.summary}
                    </p>
                  </div>

                  {/* Socratic Coaching Question */}
                  <div className="p-5 bg-amber-50/80 rounded-2xl border border-amber-200/90 shadow-xs">
                    <div className="flex items-center gap-2 text-amber-950 font-bold text-sm mb-1.5">
                      <HelpCircle className="w-4 h-4 text-amber-600" />
                      <span>Socratic Coaching Inquiry</span>
                    </div>
                    <p className="text-xs sm:text-sm text-amber-950 font-medium italic leading-relaxed">
                      "{entry.aiInsights.coachingQuestion}"
                    </p>
                  </div>

                  {/* Cognitive Reframing Perspective */}
                  <div className="p-5 bg-emerald-50/80 rounded-2xl border border-emerald-200/90 shadow-xs">
                    <div className="flex items-center gap-2 text-emerald-950 font-bold text-sm mb-1.5">
                      <TrendingUp className="w-4 h-4 text-emerald-600" />
                      <span>Cognitive Reframing Lens</span>
                    </div>
                    <p className="text-xs sm:text-sm text-emerald-950 leading-relaxed">
                      {entry.aiInsights.reframingPerspective}
                    </p>
                  </div>

                  {/* Gratitude & Silver Linings */}
                  {entry.aiInsights.gratitudeSpotlight && (
                    <div className="p-5 bg-rose-50/70 rounded-2xl border border-rose-200/90 shadow-xs">
                      <div className="flex items-center gap-2 text-rose-950 font-bold text-sm mb-1.5">
                        <Heart className="w-4 h-4 text-rose-600" />
                        <span>Gratitude &amp; Strength Spotlight</span>
                      </div>
                      <p className="text-xs sm:text-sm text-rose-950 leading-relaxed">
                        {entry.aiInsights.gratitudeSpotlight}
                      </p>
                    </div>
                  )}

                  {/* Growth Opportunities & Micro Action Steps */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {entry.aiInsights.growthOpportunities?.length > 0 && (
                      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                          Growth Opportunities
                        </h4>
                        <ul className="space-y-1.5 text-xs text-slate-600">
                          {entry.aiInsights.growthOpportunities.map((op, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-indigo-600 font-bold">•</span>
                              <span>{op}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {entry.aiInsights.actionSteps?.length > 0 && (
                      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                          Mindful Action Micro-Step
                        </h4>
                        <ul className="space-y-1.5 text-xs text-slate-600">
                          {entry.aiInsights.actionSteps.map((step, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <ArrowRight className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                              <span>{step}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Regenerate AI button */}
                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={handleGenerateInsights}
                      disabled={isGeneratingAi}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition-colors"
                    >
                      {isGeneratingAi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                      <span>Refresh AI Insights</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: SOCRATIC DIALOGUE COMPANION */}
          {activeTab === 'dialogue' && (
            <div className="max-w-3xl mx-auto flex flex-col h-[480px]">
              {/* Dialogue Header Info */}
              <div className="p-3 bg-purple-50 border border-purple-200 rounded-xl flex items-center justify-between gap-2 text-xs mb-3">
                <div className="flex items-center gap-2 text-purple-900 font-semibold">
                  <Compass className="w-4 h-4 text-purple-600" />
                  <span>Socratic Introspection Companion</span>
                </div>
                <span className="text-[11px] text-purple-700">Dialogue saved to reflection</span>
              </div>

              {/* Chat Messages scroll area */}
              <div ref={chatScrollRef} className="flex-1 overflow-y-auto space-y-3 p-3 bg-slate-50/60 rounded-2xl border border-slate-200 mb-3">
                {chatMessages.length === 0 ? (
                  <div className="text-center py-10 px-4 text-xs text-slate-500">
                    <p className="font-semibold text-slate-700 text-sm mb-1">
                      Start a mindful dialogue on this reflection
                    </p>
                    <p className="max-w-md mx-auto mb-4">
                      Ask a question about what you wrote, ask for coping strategies, or explore alternative viewpoints.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {[
                        "How can I view this situation with more self-compassion?",
                        "What is a gentle micro-habit to handle this tomorrow?",
                        "Why did this event trigger such strong emotions?",
                      ].map((starter, i) => (
                        <button
                          key={i}
                          onClick={() => setChatInput(starter)}
                          className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs transition-colors text-left"
                        >
                          "{starter}"
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  chatMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-white text-slate-800 border border-slate-200 shadow-xs'
                        }`}
                      >
                        <div className="text-[10px] font-bold opacity-60 mb-1">
                          {msg.role === 'user' ? 'You' : 'Mindful Socratic Mentor'}
                        </div>
                        <p className="whitespace-pre-wrap">{msg.text}</p>
                      </div>
                    </div>
                  ))
                )}

                {isSendingChat && (
                  <div className="flex justify-start">
                    <div className="bg-white text-slate-600 border border-slate-200 rounded-2xl px-4 py-3 text-xs flex items-center gap-2 shadow-xs">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-600" />
                      <span>Contemplating thoughtful response...</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Chat Input Bar */}
              <form onSubmit={handleSendChat} className="flex items-center gap-2">
                <input
                  id="dialogue-chat-input"
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask a question or share a follow-up thought..."
                  className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white"
                  disabled={isSendingChat}
                />
                <button
                  id="dialogue-send-btn"
                  type="submit"
                  disabled={isSendingChat || !chatInput.trim()}
                  className="p-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl shadow-xs transition-all active:scale-95 disabled:opacity-50"
                  title="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
