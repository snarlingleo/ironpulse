import type { ProgramDay } from '../types';

const KEY = 'ironpulse.liveDraft.v1';
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

export interface LiveDraft {
  v: 1;
  day: ProgramDay;
  crowded: boolean;
  rampFactor: number;
  startedAt: number;
  ids: string[];
  sets: { reps: number; load: number; done: boolean }[][];
  disabled: number[];
  pains: { level: number; exerciseId: string }[];
  savedAt: number;
}

/** Valide un brouillon brut : null s'il est absent, corrompu, incohérent ou périmé. */
export function parseDraft(raw: string | null, now: number = Date.now()): LiveDraft | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Partial<LiveDraft>;
    if (d.v !== 1 || !d.day || !Array.isArray(d.day.exercises) || !Array.isArray(d.ids) || !Array.isArray(d.sets)) {
      return null;
    }
    const n = d.day.exercises.length;
    if (d.ids.length !== n || d.sets.length !== n) return null;
    if (typeof d.savedAt !== 'number' || now - d.savedAt > MAX_AGE_MS) return null;
    return { ...d, disabled: d.disabled ?? [], pains: d.pains ?? [] } as LiveDraft;
  } catch {
    return null;
  }
}

export function loadDraft(): LiveDraft | null {
  try {
    return parseDraft(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function saveDraft(d: Omit<LiveDraft, 'v' | 'savedAt'>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...d, v: 1, savedAt: Date.now() }));
  } catch {
    /* quota ou stockage indisponible : non bloquant */
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* non bloquant */
  }
}
