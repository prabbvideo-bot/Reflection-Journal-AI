/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth } from './lib/firebase';
import {
  JournalEntry,
  ViewMode,
  AIInsights,
  ChatMessage,
} from './types';
import {
  subscribeToUserEntries,
  createJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
  calculateStreak,
  getUserSettings,
  updateUserSettings,
} from './lib/firestoreService';
import { SAMPLE_ENTRIES } from './data/sampleEntries';
import { Navbar } from './components/Navbar';
import { JournalList } from './components/JournalList';
import { JournalEditor } from './components/JournalEditor';
import { EntryDetailModal } from './components/EntryDetailModal';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { PromptInspirationModal } from './components/PromptInspirationModal';
import { AuthBanner } from './components/AuthBanner';
import { Toast } from './components/Toast';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Journal entries state
  const [entries, setEntries] = useState<JournalEntry[]>(() => {
    const localSaved = localStorage.getItem('aura_guest_entries');
    if (localSaved) {
      try {
        return JSON.parse(localSaved);
      } catch (e) {
        return SAMPLE_ENTRIES;
      }
    }
    return SAMPLE_ENTRIES;
  });

  // UI view state
  const [currentView, setCurrentView] = useState<ViewMode>('journal');
  const [isWriting, setIsWriting] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);
  const [showPromptPicker, setShowPromptPicker] = useState(false);
  const [prefilledPrompt, setPrefilledPrompt] = useState<string | undefined>(undefined);
  const [prefilledTitle, setPrefilledTitle] = useState<string | undefined>(undefined);

  // Async action states
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Listen to Firestore real-time updates when user is authenticated
  useEffect(() => {
    if (!user) {
      // Use local/sample state for unauthenticated preview
      const localSaved = localStorage.getItem('aura_guest_entries');
      if (localSaved) {
        try {
          setEntries(JSON.parse(localSaved));
        } catch {
          setEntries(SAMPLE_ENTRIES);
        }
      } else {
        setEntries(SAMPLE_ENTRIES);
      }
      return;
    }

    const unsubscribe = subscribeToUserEntries(
      user.uid,
      (firestoreEntries) => {
        setEntries(firestoreEntries);
      },
      (error) => {
        console.error('Failed to stream Firestore entries:', error);
        showToast('Firestore sync error. Check internet connection.', 'error');
      }
    );

    return () => unsubscribe();
  }, [user]);

  // Keep guest entries in local storage if not signed in
  useEffect(() => {
    if (!user && entries.length > 0) {
      localStorage.setItem('aura_guest_entries', JSON.stringify(entries));
    }
  }, [user, entries]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const streakCount = calculateStreak(entries);

  // Handle Save (Create or Update)
  const handleSaveEntry = async (
    entryData: Omit<JournalEntry, 'id' | 'userId'>,
    shouldAnalyzeWithAI: boolean
  ) => {
    setIsSaving(true);

    try {
      let finalAiInsights = entryData.aiInsights || null;

      // Trigger Gemini AI reflection synthesis if requested
      if (shouldAnalyzeWithAI) {
        try {
          const res = await fetch('/api/reflect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: entryData.title,
              content: entryData.content,
              mood: entryData.mood,
              energyLevel: entryData.energyLevel,
              tags: entryData.tags,
              promptUsed: entryData.promptUsed,
            }),
          });

          const data = await res.json();
          if (res.ok && data.success) {
            finalAiInsights = data.insights;
          } else {
            console.warn('Gemini reflection warning:', data.error);
            showToast('Saved reflection. AI analysis was queued.', 'info');
          }
        } catch (aiErr) {
          console.warn('AI analysis call failed, proceeding with save:', aiErr);
        }
      }

      const completeEntryData = {
        ...entryData,
        aiInsights: finalAiInsights,
      };

      if (user) {
        // Authenticated user -> Write to Cloud Firestore
        if (editingEntry) {
          await updateJournalEntry(user.uid, editingEntry.id, completeEntryData);
          showToast('Reflection successfully updated in Cloud Firestore!');
        } else {
          const newId = await createJournalEntry(user.uid, completeEntryData);
          showToast('Reflection securely saved to your Firestore vault!');
          
          // Open newly created entry in detail view
          const createdEntry: JournalEntry = {
            ...completeEntryData,
            id: newId,
            userId: user.uid,
          };
          setSelectedEntry(createdEntry);
        }
      } else {
        // Guest mode -> Update local array
        if (editingEntry) {
          const updated = entries.map((e) =>
            e.id === editingEntry.id ? { ...e, ...completeEntryData, updatedAt: new Date().toISOString() } : e
          );
          setEntries(updated);
          showToast('Reflection updated locally. Sign in to sync across devices.');
        } else {
          const newGuestEntry: JournalEntry = {
            ...completeEntryData,
            id: `guest-${Date.now()}`,
            userId: 'guest',
          };
          const updated = [newGuestEntry, ...entries];
          setEntries(updated);
          setSelectedEntry(newGuestEntry);
          showToast('Reflection saved! Sign in to back up to your Cloud Firestore vault.');
        }
      }

      setIsWriting(false);
      setEditingEntry(null);
      setPrefilledPrompt(undefined);
      setPrefilledTitle(undefined);
    } catch (error: any) {
      console.error('Save failed:', error);
      showToast(`Save failed: ${error.message || 'Please try again.'}`, 'error');
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle Favorite
  const handleToggleFavorite = async (entryId: string, isFavorite: boolean) => {
    if (user) {
      try {
        await updateJournalEntry(user.uid, entryId, { isFavorite });
      } catch (err: any) {
        showToast('Failed to update favorite status', 'error');
      }
    } else {
      setEntries((prev) => prev.map((e) => (e.id === entryId ? { ...e, isFavorite } : e)));
    }
  };

  // Toggle Pin
  const handleTogglePin = async (entryId: string, isPinned: boolean) => {
    if (user) {
      try {
        await updateJournalEntry(user.uid, entryId, { isPinned });
      } catch (err: any) {
        showToast('Failed to update pin status', 'error');
      }
    } else {
      setEntries((prev) => prev.map((e) => (e.id === entryId ? { ...e, isPinned } : e)));
    }
  };

  // Delete Entry
  const handleDeleteEntry = async (entryId: string) => {
    if (user) {
      try {
        await deleteJournalEntry(user.uid, entryId);
        showToast('Reflection deleted from vault');
      } catch (err: any) {
        showToast('Failed to delete reflection', 'error');
      }
    } else {
      setEntries((prev) => prev.filter((e) => e.id !== entryId));
      showToast('Reflection removed');
    }
  };

  // Update AI insights / conversation in an entry
  const handleUpdateEntryAi = async (entryId: string, insights: AIInsights, conversation: ChatMessage[]) => {
    if (user) {
      await updateJournalEntry(user.uid, entryId, {
        aiInsights: insights,
        aiConversation: conversation,
      });
    } else {
      setEntries((prev) =>
        prev.map((e) =>
          e.id === entryId
            ? { ...e, aiInsights: insights, aiConversation: conversation, updatedAt: new Date().toISOString() }
            : e
        )
      );
    }

    if (selectedEntry && selectedEntry.id === entryId) {
      setSelectedEntry((prev) => (prev ? { ...prev, aiInsights: insights, aiConversation: conversation } : null));
    }
  };

  const handleStartNewEntry = (promptText?: string, promptTitle?: string) => {
    setEditingEntry(null);
    setPrefilledPrompt(promptText);
    setPrefilledTitle(promptTitle);
    setIsWriting(true);
    setCurrentView('journal');
  };

  return (
    <div className="min-h-screen bg-slate-100/60 text-slate-900 flex flex-col font-sans selection:bg-indigo-100 selection:text-indigo-900">
      {/* Primary Navigation Bar */}
      <Navbar
        user={user}
        currentView={currentView}
        onViewChange={(v) => {
          setCurrentView(v);
          setIsWriting(false);
        }}
        onNewEntry={() => handleStartNewEntry()}
        streakCount={streakCount}
        entryCount={entries.length}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Guest Security Notice Banner if not logged in */}
        {!user && !authLoading && <AuthBanner />}

        {/* Dynamic Views */}
        {isWriting ? (
          <div className="max-w-3xl mx-auto">
            <JournalEditor
              initialEntry={
                editingEntry || {
                  promptUsed: prefilledPrompt,
                  title: prefilledTitle,
                }
              }
              onSave={handleSaveEntry}
              onCancel={() => {
                setIsWriting(false);
                setEditingEntry(null);
                setPrefilledPrompt(undefined);
              }}
              onOpenPromptPicker={() => setShowPromptPicker(true)}
              isSaving={isSaving}
            />
          </div>
        ) : (
          <>
            {currentView === 'journal' && (
              <JournalList
                entries={entries}
                onSelectEntry={(entry) => setSelectedEntry(entry)}
                onEditEntry={(entry) => {
                  setEditingEntry(entry);
                  setIsWriting(true);
                }}
                onDeleteEntry={handleDeleteEntry}
                onToggleFavorite={handleToggleFavorite}
                onTogglePin={handleTogglePin}
                onNewEntry={() => handleStartNewEntry()}
                onOpenPromptPicker={() => setShowPromptPicker(true)}
              />
            )}

            {currentView === 'analytics' && (
              <AnalyticsDashboard
                entries={entries}
                streakCount={streakCount}
                onNewEntry={() => handleStartNewEntry()}
              />
            )}

            {currentView === 'digest' && (
              <AnalyticsDashboard
                entries={entries}
                streakCount={streakCount}
                onNewEntry={() => handleStartNewEntry()}
              />
            )}

            {currentView === 'prompts' && (
              <div className="max-w-4xl mx-auto">
                <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
                  <div className="flex items-center justify-between pb-5 border-b border-slate-100 mb-6">
                    <div>
                      <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                        Curated &amp; AI Prompt Studio
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Select any contemplative inquiry below to start a guided reflection.
                      </p>
                    </div>
                  </div>
                  <PromptInspirationModal
                    onClose={() => setCurrentView('journal')}
                    onSelectPrompt={(prompt, title) => handleStartNewEntry(prompt, title)}
                  />
                </div>
              </div>
            )}
          </>
        )}

        {/* Entry Detail & Socratic Dialogue Modal */}
        {selectedEntry && (
          <EntryDetailModal
            entry={selectedEntry}
            onClose={() => setSelectedEntry(null)}
            onEdit={(entry) => {
              setSelectedEntry(null);
              setEditingEntry(entry);
              setIsWriting(true);
            }}
            onDelete={(id) => {
              handleDeleteEntry(id);
              setSelectedEntry(null);
            }}
            onToggleFavorite={handleToggleFavorite}
            onTogglePin={handleTogglePin}
            onUpdateEntryAi={handleUpdateEntryAi}
          />
        )}

        {/* Prompt Picker Modal Overlay */}
        {showPromptPicker && (
          <PromptInspirationModal
            onClose={() => setShowPromptPicker(false)}
            onSelectPrompt={(prompt, title) => {
              setPrefilledPrompt(prompt);
              if (title) setPrefilledTitle(title);
              setShowPromptPicker(false);
              if (!isWriting) setIsWriting(true);
            }}
          />
        )}
      </main>

      {/* Global Toast Alert Banner */}
      <Toast
        message={toast?.message || null}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
