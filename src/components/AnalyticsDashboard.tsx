import React, { useState, useMemo } from 'react';
import {
  JournalEntry,
  MOOD_DICTIONARY,
  MoodType,
  DigestReport,
} from '../types';
import {
  BarChart3,
  TrendingUp,
  Flame,
  Zap,
  Sparkles,
  Calendar,
  Tag,
  Loader2,
  CheckCircle2,
  ArrowRight,
  BookOpen,
  Heart,
  Smile,
  Compass,
} from 'lucide-react';

interface AnalyticsDashboardProps {
  entries: JournalEntry[];
  streakCount: number;
  onNewEntry: () => void;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  entries,
  streakCount,
  onNewEntry,
}) => {
  const [digestTimeframe, setDigestTimeframe] = useState<'week' | 'month'>('week');
  const [digest, setDigest] = useState<DigestReport | null>(null);
  const [isGeneratingDigest, setIsGeneratingDigest] = useState(false);

  // Compute analytics
  const stats = useMemo(() => {
    const totalEntries = entries.length;
    if (totalEntries === 0) {
      return {
        total: 0,
        streak: streakCount,
        topMood: 'reflective' as MoodType,
        avgEnergy: 0,
        aiEntriesCount: 0,
        moodCounts: {} as Record<string, number>,
        topTags: [] as { tag: string; count: number }[],
      };
    }

    const moodCounts: Record<string, number> = {};
    let totalEnergy = 0;
    let aiCount = 0;
    const tagMap: Record<string, number> = {};

    entries.forEach((e) => {
      moodCounts[e.mood] = (moodCounts[e.mood] || 0) + 1;
      totalEnergy += e.energyLevel || 3;
      if (e.aiInsights) aiCount++;
      e.tags?.forEach((t) => {
        const clean = t.toLowerCase().trim();
        tagMap[clean] = (tagMap[clean] || 0) + 1;
      });
    });

    // Find top mood
    let maxMood: MoodType = 'reflective';
    let maxMoodCount = 0;
    for (const [m, count] of Object.entries(moodCounts)) {
      if (count > maxMoodCount) {
        maxMoodCount = count;
        maxMood = m as MoodType;
      }
    }

    // Top tags
    const sortedTags = Object.entries(tagMap)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      total: totalEntries,
      streak: streakCount,
      topMood: maxMood,
      avgEnergy: Number((totalEnergy / totalEntries).toFixed(1)),
      aiEntriesCount: aiCount,
      moodCounts,
      topTags: sortedTags,
    };
  }, [entries, streakCount]);

  const handleGenerateDigest = async () => {
    if (entries.length === 0) {
      alert('Write a few reflections first to generate an AI period synthesis.');
      return;
    }

    setIsGeneratingDigest(true);
    try {
      const res = await fetch('/api/journal/digest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entries,
          timeframe: digestTimeframe,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to synthesize journal digest');
      }

      setDigest(data.digest);
    } catch (err: any) {
      alert(`Digest generation failed: ${err.message}`);
    } finally {
      setIsGeneratingDigest(false);
    }
  };

  const topMoodConfig = MOOD_DICTIONARY[stats.topMood] || MOOD_DICTIONARY.reflective;

  return (
    <div className="space-y-7 max-w-6xl mx-auto">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-md">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-xs font-semibold text-indigo-200 backdrop-blur-xs mb-3">
              <Compass className="w-3.5 h-3.5" />
              <span>Mindful Reflection Intelligence</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Mindfulness &amp; Mood Evolution
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl leading-relaxed">
              Track how your emotional state, vitality, and recurring themes transform over time through reflective journaling and AI synthesis.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              id="analytics-write-btn"
              onClick={onNewEntry}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white text-slate-900 hover:bg-slate-100 rounded-xl text-xs font-bold transition-all shadow-sm active:scale-95"
            >
              <BookOpen className="w-4 h-4 text-indigo-600" />
              <span>New Entry</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mt-6 pt-6 border-t border-white/10">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 backdrop-blur-xs">
            <div className="flex items-center gap-2 text-indigo-300 text-xs font-medium mb-1">
              <BookOpen className="w-4 h-4" />
              <span>Total Entries</span>
            </div>
            <p className="text-2xl font-bold">{stats.total}</p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 backdrop-blur-xs">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-medium mb-1">
              <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
              <span>Active Streak</span>
            </div>
            <p className="text-2xl font-bold">{stats.streak} {stats.streak === 1 ? 'day' : 'days'}</p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 backdrop-blur-xs">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-medium mb-1">
              <Smile className="w-4 h-4" />
              <span>Dominant Mood</span>
            </div>
            <p className="text-base sm:text-lg font-bold truncate">
              {topMoodConfig.emoji} {topMoodConfig.label}
            </p>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-3.5 backdrop-blur-xs">
            <div className="flex items-center gap-2 text-rose-300 text-xs font-medium mb-1">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Avg. Vitality</span>
            </div>
            <p className="text-2xl font-bold">{stats.avgEnergy} <span className="text-xs text-slate-400 font-normal">/ 5</span></p>
          </div>
        </div>
      </div>

      {/* Mood Distribution & Tag Clouds */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Mood Distribution Breakdown */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              <span>Emotional Spectrum Breakdown</span>
            </h3>
            <span className="text-xs text-slate-400">{stats.total} total logs</span>
          </div>

          {stats.total === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No entries logged yet. Write a reflection to begin tracking emotional patterns.
            </p>
          ) : (
            <div className="space-y-3">
              {(Object.keys(MOOD_DICTIONARY) as MoodType[]).map((mKey) => {
                const config = MOOD_DICTIONARY[mKey];
                const count = stats.moodCounts[mKey] || 0;
                const percentage = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                if (count === 0 && stats.total > 5) return null; // hide 0s if many entries

                return (
                  <div key={mKey} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-slate-700">
                        <span>{config.emoji}</span>
                        <span>{config.label}</span>
                      </span>
                      <span className="font-semibold text-slate-900">
                        {count} <span className="text-slate-400 font-normal">({percentage}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-slate-900 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Key Themes & Tag Cloud */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Tag className="w-4 h-4 text-purple-600" />
                <span>Recurring Themes &amp; Mindful Tags</span>
              </h3>
              <span className="text-xs text-slate-400">{stats.topTags.length} active tags</span>
            </div>

            {stats.topTags.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Add tags to your reflections to reveal recurring life patterns and focus areas.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2 pt-2">
                {stats.topTags.map(({ tag, count }) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 shadow-2xs"
                  >
                    <span>#{tag}</span>
                    <span className="px-1.5 py-0.2 bg-white rounded-full text-[10px] text-indigo-700 border border-slate-200">
                      {count}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 p-4 bg-indigo-50/60 rounded-2xl border border-indigo-100 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-indigo-950 font-medium">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>AI Reframed Entries: {stats.aiEntriesCount} / {stats.total}</span>
            </div>
            <span className="text-[11px] text-indigo-700 font-semibold">
              {stats.total > 0 ? Math.round((stats.aiEntriesCount / stats.total) * 100) : 0}% analyzed
            </span>
          </div>
        </div>
      </div>

      {/* AI Period Synthesis & Digest Section */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200 mb-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Gemini AI Digest Synthesizer</span>
            </div>
            <h3 className="text-xl font-bold text-slate-900 tracking-tight">
              Biographical Reflection Synthesis
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Distill your recent entries into emotional narratives, breakthroughs, and guided intentions.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 border border-slate-200">
              <button
                onClick={() => setDigestTimeframe('week')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  digestTimeframe === 'week'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Weekly Digest
              </button>
              <button
                onClick={() => setDigestTimeframe('month')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  digestTimeframe === 'month'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Monthly Digest
              </button>
            </div>

            <button
              id="generate-digest-btn"
              onClick={handleGenerateDigest}
              disabled={isGeneratingDigest || entries.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-all disabled:opacity-50"
            >
              {isGeneratingDigest ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Synthesizing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Synthesize Digest</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Digest Output Area */}
        {digest ? (
          <div className="mt-6 space-y-5 animate-in fade-in">
            {/* Digest Title & Overview */}
            <div className="p-5 bg-gradient-to-br from-indigo-50/80 via-purple-50/40 to-slate-50 rounded-2xl border border-indigo-100">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-base font-bold text-slate-900 tracking-tight">
                  "{digest.periodTitle}"
                </h4>
                <span className="text-xs text-indigo-700 bg-white px-2.5 py-0.5 rounded-full border border-indigo-200 font-semibold">
                  Synthesized {digest.entryCount} entries
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {digest.emotionalArcSummary}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Breakthrough Realizations */}
              <div className="p-5 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl">
                <h5 className="text-xs font-bold text-emerald-950 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  <span>Core Realizations &amp; Breakthroughs</span>
                </h5>
                <ul className="space-y-1.5 text-xs text-emerald-900">
                  {digest.breakthroughInsights?.map((item, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Guiding Focus */}
              <div className="p-5 bg-amber-50/70 border border-amber-200/80 rounded-2xl flex flex-col justify-between">
                <div>
                  <h5 className="text-xs font-bold text-amber-950 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Heart className="w-4 h-4 text-amber-600" />
                    <span>Recommended Guiding Intention</span>
                  </h5>
                  <p className="text-xs sm:text-sm text-amber-950 leading-relaxed italic">
                    "{digest.recommendedFocus}"
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 text-center py-8 text-xs text-slate-500 bg-slate-50/60 rounded-2xl border border-dashed border-slate-200">
            <Sparkles className="w-6 h-6 text-indigo-400 mx-auto mb-2 opacity-60" />
            <p className="font-semibold text-slate-700">No digest generated yet for this period</p>
            <p className="mt-0.5">Click "Synthesize Digest" above to generate your AI personal development summary.</p>
          </div>
        )}
      </div>
    </div>
  );
};
