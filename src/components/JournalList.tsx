import React, { useState, useMemo } from 'react';
import {
  JournalEntry,
  MoodType,
  MOOD_DICTIONARY,
} from '../types';
import {
  Search,
  Pin,
  Star,
  Sparkles,
  Calendar,
  Zap,
  Tag,
  ArrowUpDown,
  Filter,
  Trash2,
  Edit3,
  BookOpen,
  Plus,
  Compass,
} from 'lucide-react';

interface JournalListProps {
  entries: JournalEntry[];
  onSelectEntry: (entry: JournalEntry) => void;
  onEditEntry: (entry: JournalEntry) => void;
  onDeleteEntry: (entryId: string) => void;
  onToggleFavorite: (entryId: string, isFavorite: boolean) => void;
  onTogglePin: (entryId: string, isPinned: boolean) => void;
  onNewEntry: () => void;
  onOpenPromptPicker: () => void;
}

export const JournalList: React.FC<JournalListProps> = ({
  entries,
  onSelectEntry,
  onEditEntry,
  onDeleteEntry,
  onToggleFavorite,
  onTogglePin,
  onNewEntry,
  onOpenPromptPicker,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMoodFilter, setSelectedMoodFilter] = useState<string>('all');
  const [filterFavoritesOnly, setFilterFavoritesOnly] = useState(false);
  const [filterPinnedOnly, setFilterPinnedOnly] = useState(false);
  const [filterWithAiOnly, setFilterWithAiOnly] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'energy'>('newest');

  // Filter & Sort Logic
  const filteredEntries = useMemo(() => {
    return entries
      .filter((entry) => {
        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchTitle = entry.title?.toLowerCase().includes(q);
          const matchContent = entry.content?.toLowerCase().includes(q);
          const matchTags = entry.tags?.some((t) => t.toLowerCase().includes(q));
          const matchAiSummary = entry.aiInsights?.summary?.toLowerCase().includes(q);
          const matchThemes = entry.aiInsights?.keyThemes?.some((t) => t.toLowerCase().includes(q));
          if (!matchTitle && !matchContent && !matchTags && !matchAiSummary && !matchThemes) {
            return false;
          }
        }

        // Mood filter
        if (selectedMoodFilter !== 'all' && entry.mood !== selectedMoodFilter) {
          return false;
        }

        // Favorite filter
        if (filterFavoritesOnly && !entry.isFavorite) {
          return false;
        }

        // Pinned filter
        if (filterPinnedOnly && !entry.isPinned) {
          return false;
        }

        // AI filter
        if (filterWithAiOnly && !entry.aiInsights) {
          return false;
        }

        return true;
      })
      .sort((a, b) => {
        // Pinned always bubble to top unless sorted strictly
        if (a.isPinned !== b.isPinned) {
          return a.isPinned ? -1 : 1;
        }

        if (sortBy === 'oldest') {
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        if (sortBy === 'energy') {
          return (b.energyLevel || 3) - (a.energyLevel || 3);
        }
        // Default newest
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [entries, searchQuery, selectedMoodFilter, filterFavoritesOnly, filterPinnedOnly, filterWithAiOnly, sortBy]);

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return 'Recent';
    }
  };

  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="journal-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search reflections, insights, tags, keywords..."
              className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:bg-white transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-semibold"
              >
                Clear
              </button>
            )}
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-2">
            <div className="relative flex items-center">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-500 absolute left-3 pointer-events-none" />
              <select
                id="journal-sort-select"
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className="pl-8 pr-7 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900 cursor-pointer appearance-none"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="energy">Highest Energy</option>
              </select>
            </div>
          </div>
        </div>

        {/* Filter Pills & Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          {/* Quick Filters */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <button
              id="filter-favs-btn"
              onClick={() => setFilterFavoritesOnly(!filterFavoritesOnly)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium border transition-all ${
                filterFavoritesOnly
                  ? 'bg-amber-50 text-amber-800 border-amber-300 font-semibold'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Star className={`w-3 h-3 ${filterFavoritesOnly ? 'fill-amber-500 text-amber-600' : ''}`} />
              <span>Favorites</span>
            </button>

            <button
              id="filter-pinned-btn"
              onClick={() => setFilterPinnedOnly(!filterPinnedOnly)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium border transition-all ${
                filterPinnedOnly
                  ? 'bg-indigo-50 text-indigo-800 border-indigo-300 font-semibold'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Pin className={`w-3 h-3 ${filterPinnedOnly ? 'fill-indigo-600 text-indigo-600' : ''}`} />
              <span>Pinned</span>
            </button>

            <button
              id="filter-ai-btn"
              onClick={() => setFilterWithAiOnly(!filterWithAiOnly)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium border transition-all ${
                filterWithAiOnly
                  ? 'bg-purple-50 text-purple-800 border-purple-300 font-semibold'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Sparkles className="w-3 h-3 text-purple-600" />
              <span>Has AI Insights</span>
            </button>
          </div>

          {/* Mood Filter Pill Dropdown/Tabs */}
          <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-1 sm:pb-0">
            <button
              onClick={() => setSelectedMoodFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                selectedMoodFilter === 'all'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              All Moods
            </button>
            {(Object.keys(MOOD_DICTIONARY) as MoodType[]).slice(0, 5).map((mKey) => {
              const m = MOOD_DICTIONARY[mKey];
              const isSelected = selectedMoodFilter === mKey;
              return (
                <button
                  key={mKey}
                  onClick={() => setSelectedMoodFilter(isSelected ? 'all' : mKey)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium border transition-all ${
                    isSelected
                      ? `${m.bgLight} ${m.borderLight} ${m.color} font-bold`
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <span>{m.emoji}</span>
                  <span className="hidden lg:inline">{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Entries List / Cards */}
      {filteredEntries.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 text-center max-w-xl mx-auto shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center mx-auto mb-4">
            <BookOpen className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 tracking-tight">
            {entries.length === 0 ? 'Your Reflection Vault is Waiting' : 'No matching reflections found'}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
            {entries.length === 0
              ? 'Start by writing your first journal entry. Gemini AI will gently illuminate emotional arcs, cognitive reframings, and mindful coaching questions.'
              : 'Try clearing your search filters or searching for different keywords.'}
          </p>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              id="empty-state-write-btn"
              onClick={onNewEntry}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Write First Reflection</span>
            </button>
            <button
              id="empty-state-prompt-btn"
              onClick={onOpenPromptPicker}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-semibold transition-all"
            >
              <Compass className="w-4 h-4" />
              <span>Browse Prompt Deck</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filteredEntries.map((entry) => {
            const moodConfig = MOOD_DICTIONARY[entry.mood] || MOOD_DICTIONARY.reflective;
            return (
              <div
                key={entry.id}
                id={`journal-card-${entry.id}`}
                onClick={() => onSelectEntry(entry)}
                className="group relative bg-white hover:bg-slate-50/70 rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between hover:border-slate-300"
              >
                {/* Card Top Metadata */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    {/* Mood Badge */}
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${moodConfig.bgLight} ${moodConfig.borderLight} ${moodConfig.color}`}
                      >
                        <span>{moodConfig.emoji}</span>
                        <span>{moodConfig.label}</span>
                      </span>

                      {/* Energy dots */}
                      <span
                        className="inline-flex items-center gap-0.5 px-2 py-1 bg-slate-100 rounded-md text-[11px] font-medium text-slate-600"
                        title={`Energy: ${entry.energyLevel || 3}/5`}
                      >
                        <Zap className="w-3 h-3 text-amber-500" />
                        <span>{entry.energyLevel || 3}/5</span>
                      </span>
                    </div>

                    {/* Quick Pin / Favorite controls */}
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onTogglePin(entry.id, !entry.isPinned)}
                        className={`p-1.5 rounded-lg transition-colors ${
                          entry.isPinned
                            ? 'text-indigo-600 bg-indigo-50 border border-indigo-200'
                            : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                        }`}
                        title={entry.isPinned ? 'Unpin reflection' : 'Pin to top'}
                      >
                        <Pin className={`w-3.5 h-3.5 ${entry.isPinned ? 'fill-indigo-600' : ''}`} />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleFavorite(entry.id, !entry.isFavorite)}
                        className={`p-1.5 rounded-lg transition-colors ${
                          entry.isFavorite
                            ? 'text-amber-500 bg-amber-50 border border-amber-200'
                            : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                        }`}
                        title={entry.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
                      >
                        <Star className={`w-3.5 h-3.5 ${entry.isFavorite ? 'fill-amber-500' : ''}`} />
                      </button>
                    </div>
                  </div>

                  {/* Title & Date */}
                  <div className="mb-2">
                    <div className="flex items-center gap-2 text-[11px] text-slate-400 mb-1">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>{formatDate(entry.createdAt)}</span>
                      <span>•</span>
                      <span>{formatTime(entry.createdAt)}</span>
                    </div>
                    <h4 className="text-base font-bold text-slate-900 group-hover:text-indigo-950 transition-colors line-clamp-1">
                      {entry.title || 'Untitled Reflection'}
                    </h4>
                  </div>

                  {/* Body preview */}
                  <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed font-normal mb-3">
                    {entry.content}
                  </p>

                  {/* AI Insights Snippet preview if available */}
                  {entry.aiInsights && (
                    <div className="mb-3 p-3 bg-gradient-to-br from-indigo-50/80 to-purple-50/40 rounded-xl border border-indigo-100 text-xs">
                      <div className="flex items-center gap-1.5 text-indigo-900 font-semibold mb-1">
                        <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                        <span>AI Coaching Perspective:</span>
                      </div>
                      <p className="text-slate-700 italic line-clamp-2 text-[11px] leading-relaxed">
                        "{entry.aiInsights.coachingQuestion || entry.aiInsights.summary}"
                      </p>
                    </div>
                  )}
                </div>

                {/* Card Footer: Tags & Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 mt-auto">
                  {/* Tag Chips */}
                  <div className="flex flex-wrap items-center gap-1 overflow-hidden max-h-6">
                    {entry.tags?.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-0.5 px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-medium"
                      >
                        <Tag className="w-2.5 h-2.5 text-slate-400" />
                        <span>{tag}</span>
                      </span>
                    ))}
                    {entry.tags && entry.tags.length > 3 && (
                      <span className="text-[10px] text-slate-400">+{entry.tags.length - 3}</span>
                    )}
                  </div>

                  {/* Card quick actions */}
                  <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => onEditEntry(entry)}
                      className="p-1 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-100 transition-colors"
                      title="Edit Entry"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-md hover:bg-rose-50 transition-colors"
                      title="Delete Entry"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
