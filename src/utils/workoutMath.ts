import type { Exercise } from '../data/exerciseTypes';
import { fmt } from './feedback';
import { loadStep } from './physiology';

export const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25] as const;

export const PLATE_COLOR: Record<number, string> = {
  25: '#ef4444', 20: '#3b82f6', 15: '#eab308', 10: '#22c55e', 5: '#f5f5f5', 2.5: '#9ca3af', 1.25: '#6b7280',
};

export interface PlateResult { perSide: number[]; achieved: number }

/** Disques à charger de chaque côté, du plus lourd (près du centre) au plus léger. */
export function platesPerSide(target: number, bar: number = 20): PlateResult {
  if (target <= bar) return { perSide: [], achieved: bar };
  let rest = (target - bar) / 2;
  const perSide: number[] = [];
  for (const p of PLATES) {
    while (rest + 1e-9 >= p) {
      perSide.push(p);
      rest -= p;
    }
  }
  return { perSide, achieved: bar + 2 * perSide.reduce((a, b) => a + b, 0) };
}

export interface WarmupSet { loadKg: number; reps: number }

/** Montée en gamme jusqu'à la charge de travail. */
export function warmupSets(work: number, opts: { bar?: number; step?: number } = {}): WarmupSet[] {
  const step = opts.step ?? 2.5;
  const floor = opts.bar ?? 0;
  if (work <= 0) return [];
  const scheme: [number, number][] =
    work >= 100 ? [[0.4, 8], [0.6, 5], [0.75, 3], [0.9, 1]]
    : work >= 40 ? [[0.5, 8], [0.7, 4], [0.85, 2]]
    : work >= 20 ? [[0.6, 6]]
    : [];
  const out: WarmupSet[] = [];
  let prev = -1;
  for (const [pct, reps] of scheme) {
    const load = Math.max(floor, Math.round((work * pct) / step) * step);
    if (load >= work || load <= prev) continue;
    out.push({ loadKg: load, reps });
    prev = load;
  }
  return out;
}

export interface LoggedSet { reps: number; loadKg: number }
export interface Suggestion { label: string; loadKg: number; reps: number }

/** Propose +charge ou +1 rep dès que toutes les séries ont atteint la fourchette haute. */
export function suggestOverload(
  ex: Exercise, last: readonly LoggedSet[], repMin: number, repMax: number,
): Suggestion | null {
  if (last.length === 0) return null;
  if (!last.every((s) => s.reps >= repMax)) return null;
  const load = Math.max(...last.map((s) => s.loadKg));
  if (ex.isometric) return { label: '+5 s', loadKg: load, reps: repMax + 5 };
  if (load <= 0) return { label: '+1 rep', loadKg: 0, reps: repMax + 1 };
  const step = loadStep(ex);
  return { label: `+${fmt(step)} kg`, loadKg: load + step, reps: repMin };
}

/** Formule d'Epley. */
export const est1RM = (reps: number, loadKg: number): number =>
  reps <= 1 ? loadKg : Math.round(loadKg * (1 + reps / 30) * 10) / 10;
