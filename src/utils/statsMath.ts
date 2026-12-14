import { getExercise } from '../data/exercises';
import type { MuscleGroup, SetLog } from '../types';

/** Séries hebdomadaires de travail : minimum efficace, zone optimale, maximum récupérable. */
export interface Landmark { mev: number; mav: number; mrv: number }

export const LANDMARKS: Record<MuscleGroup, Landmark> = {
  chest: { mev: 8, mav: 14, mrv: 22 },
  back: { mev: 8, mav: 16, mrv: 25 },
  shoulders: { mev: 6, mav: 14, mrv: 22 },
  biceps: { mev: 6, mav: 14, mrv: 20 },
  triceps: { mev: 4, mav: 10, mrv: 18 },
  quads: { mev: 6, mav: 12, mrv: 20 },
  hamstrings: { mev: 4, mav: 10, mrv: 16 },
  glutes: { mev: 0, mav: 8, mrv: 16 },
  calves: { mev: 6, mav: 12, mrv: 20 },
  core: { mev: 0, mav: 10, mrv: 20 },
};

export type Zone = 'low' | 'effective' | 'optimal' | 'high';

export function zoneOf(sets: number, g: MuscleGroup): Zone {
  const l = LANDMARKS[g];
  if (sets > l.mrv) return 'high';
  if (sets >= l.mav) return 'optimal';
  if (sets >= l.mev && sets > 0) return 'effective';
  return 'low';
}

export const ZONE_LABEL: Record<Zone, string> = {
  low: 'Sous le minimum', effective: 'Efficace', optimal: 'Optimal', high: 'Au-dessus du maximum',
};

/** Séries de travail par muscle ; le muscle secondaire compte pour une demi-série. */
export function weeklyVolume(sets: readonly SetLog[]): Record<MuscleGroup, number> {
  const out = Object.fromEntries(
    (Object.keys(LANDMARKS) as MuscleGroup[]).map((g) => [g, 0]),
  ) as Record<MuscleGroup, number>;
  for (const s of sets) {
    if (s.isWarmup) continue;
    const ex = getExercise(s.exerciseId);
    if (!ex) continue;
    out[ex.muscleGroup] += 1;
    for (const m of ex.secondaryMuscles) out[m] += 0.5;
  }
  for (const g of Object.keys(out) as MuscleGroup[]) out[g] = Math.round(out[g] * 10) / 10;
  return out;
}

export interface Balance { push: number; pull: number; ratio: number | null; verdict: string }

export function pushPullBalance(sets: readonly SetLog[]): Balance {
  let push = 0;
  let pull = 0;
  for (const s of sets) {
    if (s.isWarmup) continue;
    const p = getExercise(s.exerciseId)?.movementPattern;
    if (p === 'push') push += 1;
    else if (p === 'pull') pull += 1;
  }
  if (push === 0 && pull === 0) return { push, pull, ratio: null, verdict: 'Aucune donnée cette semaine.' };
  const ratio = pull === 0 ? null : Math.round((push / pull) * 100) / 100;
  let verdict = 'Équilibre correct.';
  if (pull === 0 || (ratio !== null && ratio > 1.3)) verdict = 'Trop de poussée : ajoute des séries de tirage (dos, face pull).';
  else if (ratio !== null && ratio < 0.7) verdict = 'Beaucoup de tirage : ajoute des séries de poussée.';
  return { push, pull, ratio, verdict };
}
