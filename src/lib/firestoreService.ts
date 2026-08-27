import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  onSnapshot,
  getDocs,
  getDoc,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebase';
import { JournalEntry, UserSettings } from '../types';

/**
 * Strips all undefined properties from an object recursively to guarantee
 * zero-crash Firestore payload hygiene.
 */
export function sanitizePayload<T>(obj: T): T {
  if (obj === null || obj === undefined) {
    return null as unknown as T;
  }
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizePayload(item)) as unknown as T;
  }
  if (typeof obj === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined) {
        sanitized[key] = sanitizePayload(value);
      }
    }
    return sanitized;
  }
  return obj;
}

/**
 * Returns reference to a user's isolated entries collection
 * Path: /users/{userId}/entries
 */
export function getUserEntriesRef(userId: string) {
  return collection(db, 'users', userId, 'entries');
}

/**
 * Subscribes to real-time updates for an authenticated user's journal entries.
 */
export function subscribeToUserEntries(
  userId: string,
  onData: (entries: JournalEntry[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  if (!userId) {
    onData([]);
    return () => {};
  }

  const entriesRef = getUserEntriesRef(userId);
  const q = query(entriesRef, orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: JournalEntry[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        items.push({
          id: docSnap.id,
          userId,
          title: data.title || '',
          content: data.content || '',
          mood: data.mood || 'reflective',
          energyLevel: data.energyLevel || 3,
          tags: Array.isArray(data.tags) ? data.tags : [],
          promptUsed: data.promptUsed || undefined,
          aiInsights: data.aiInsights || null,
          aiConversation: Array.isArray(data.aiConversation) ? data.aiConversation : [],
          isFavorite: Boolean(data.isFavorite),
          isPinned: Boolean(data.isPinned),
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt || new Date().toISOString(),
        });
      });
      onData(items);
    },
    (error) => {
      console.error('Firestore onSnapshot error on user entries:', error);
      onError(error);
    }
  );
}

/**
 * Creates a new journal entry under the user's isolated subcollection.
 */
export async function createJournalEntry(
  userId: string,
  entryData: Omit<JournalEntry, 'id' | 'userId'>
): Promise<string> {
  if (!userId) throw new Error('Authentication required to save journal entry.');

  const entriesRef = getUserEntriesRef(userId);
  const newDocRef = doc(entriesRef);
  const now = new Date().toISOString();

  const payload: JournalEntry = {
    ...entryData,
    id: newDocRef.id,
    userId,
    createdAt: entryData.createdAt || now,
    updatedAt: now,
  };

  const cleanPayload = sanitizePayload(payload);
  await setDoc(newDocRef, cleanPayload);
  return newDocRef.id;
}

/**
 * Updates an existing journal entry.
 */
export async function updateJournalEntry(
  userId: string,
  entryId: string,
  updates: Partial<JournalEntry>
): Promise<void> {
  if (!userId) throw new Error('Authentication required.');
  const docRef = doc(db, 'users', userId, 'entries', entryId);

  const payload = {
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  const cleanPayload = sanitizePayload(payload);
  await updateDoc(docRef, cleanPayload);
}

/**
 * Deletes a journal entry.
 */
export async function deleteJournalEntry(userId: string, entryId: string): Promise<void> {
  if (!userId) throw new Error('Authentication required.');
  const docRef = doc(db, 'users', userId, 'entries', entryId);
  await deleteDoc(docRef);
}

/**
 * Loads user settings / streak info
 */
export async function getUserSettings(userId: string): Promise<UserSettings> {
  const docRef = doc(db, 'users', userId, 'profile', 'settings');
  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as UserSettings;
    }
  } catch (err) {
    console.warn('Could not fetch user settings:', err);
  }
  return {
    streakCount: 0,
    lastEntryDate: '',
    customPrompts: [],
  };
}

/**
 * Updates user settings and calculates streak progression
 */
export async function updateUserSettings(userId: string, settings: Partial<UserSettings>): Promise<void> {
  if (!userId) return;
  const docRef = doc(db, 'users', userId, 'profile', 'settings');
  const clean = sanitizePayload(settings);
  await setDoc(docRef, clean, { merge: true });
}

/**
 * Calculate reflection streak
 */
export function calculateStreak(entries: JournalEntry[]): number {
  if (!entries || entries.length === 0) return 0;
  
  // Extract unique dates in YYYY-MM-DD
  const dates = Array.from(
    new Set(
      entries
        .map((e) => {
          try {
            return new Date(e.createdAt).toISOString().split('T')[0];
          } catch {
            return null;
          }
        })
        .filter(Boolean) as string[]
    )
  ).sort().reverse();

  if (dates.length === 0) return 0;

  const today = new Date().toISOString().split('T')[0];
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

  // If latest entry is not today or yesterday, streak is broken
  const latest = dates[0];
  if (latest !== today && latest !== yesterday) {
    return 0;
  }

  let streak = 1;
  let current = new Date(latest);

  for (let i = 1; i < dates.length; i++) {
    const prevExpected = new Date(current.getTime() - 86400000).toISOString().split('T')[0];
    if (dates[i] === prevExpected) {
      streak++;
      current = new Date(dates[i]);
    } else {
      break;
    }
  }

  return streak;
}
