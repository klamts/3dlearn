import { ProgressState } from '../types/scenario';

const STORAGE_KEY = 'scenelingua_3d_progress_v1';

const DEFAULT_PROGRESS: ProgressState = {
  xp: 0,
  streak: 1,
  discoveredVocab: {},
  huntCompleted: {},
  quizCompleted: {},
  bookmarkedIds: [],
};

export function loadProgress(): ProgressState {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      streak: typeof parsed.streak === 'number' ? parsed.streak : 1,
      discoveredVocab: parsed.discoveredVocab && typeof parsed.discoveredVocab === 'object' ? parsed.discoveredVocab : {},
      huntCompleted: parsed.huntCompleted && typeof parsed.huntCompleted === 'object' ? parsed.huntCompleted : {},
      quizCompleted: parsed.quizCompleted && typeof parsed.quizCompleted === 'object' ? parsed.quizCompleted : {},
      bookmarkedIds: Array.isArray(parsed.bookmarkedIds) ? parsed.bookmarkedIds : [],
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(state: ProgressState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}
