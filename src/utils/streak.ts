import { db, getStreak } from '../db/db';
import type { HealthStatus, StreakState } from '../types';
import { diffDays, todayISO } from './date';

/** Écart maximal toléré entre deux séances pour que la série continue. */
export const maxGapDays = (daysPerWeek: number): number => Math.ceil(7 / daysPerWeek) + 1;

/** Gèle la série pendant un arrêt médical. Au retour, l'horloge repart d'aujourd'hui : aucune perte. */
export async function syncStreakWithHealth(status: HealthStatus, today: string = todayISO()): Promise<StreakState> {
  const state = await getStreak();
  const shouldFreeze = status === 'medical_leave';
  if (shouldFreeze === state.frozen) return state;
  const next: StreakState = {
    ...state,
    frozen: shouldFreeze,
    lastTrainingDate: shouldFreeze ? state.lastTrainingDate : today,
  };
  await db.streak.put(next);
  return next;
}

export async function recordTraining(date: string, daysPerWeek: number): Promise<StreakState> {
  const state = await getStreak();
  if (state.frozen || state.lastTrainingDate === date) return state;
  const gap = state.lastTrainingDate ? diffDays(state.lastTrainingDate, date) : null;
  const current = gap !== null && gap <= maxGapDays(daysPerWeek) ? state.current + 1 : 1;
  const next: StreakState = {
    ...state,
    current,
    best: Math.max(state.best, current),
    lastTrainingDate: date,
  };
  await db.streak.put(next);
  return next;
}

/** Valeur à afficher : 0 si la série est rompue, valeur figée pendant un arrêt. */
export function effectiveStreak(state: StreakState, daysPerWeek: number, today: string = todayISO()): number {
  if (state.frozen || !state.lastTrainingDate) return state.current;
  return diffDays(state.lastTrainingDate, today) > maxGapDays(daysPerWeek) ? 0 : state.current;
}
