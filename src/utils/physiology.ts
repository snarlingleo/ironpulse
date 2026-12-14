import type { AnimKey, Exercise } from '../data/exerciseTypes';
import type { Goal, Level, UserProfile, ZoneMark } from '../types';
import { diffDays } from './date';

type BodyInputs = Pick<UserProfile, 'sex' | 'age' | 'heightCm' | 'weightKg'>;
type NutritionInputs = BodyInputs &
  Pick<UserProfile, 'goal' | 'level' | 'durationMin' | 'healthStatus' | 'zones'>;

/* ───────────── Métabolisme ───────────── */

/** Mifflin-St Jeor (kcal/jour). */
export function computeBMR(p: BodyInputs): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return Math.round(base + (p.sex === 'male' ? 5 : -161));
}

export function hasActiveInjury(zones: readonly ZoneMark[]): boolean {
  return zones.some((z) => z.severity === 'red');
}

/** Mode cicatrisation : arrêt, reprise ou au moins une zone rouge. */
export function isHealingMode(p: Pick<UserProfile, 'healthStatus' | 'zones'>): boolean {
  return p.healthStatus !== 'active' || hasActiveInjury(p.zones);
}

export interface DayTargets {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  waterMl: number;
}

export interface NutritionPlan {
  bmr: number;
  on: DayTargets;
  off: DayTargets;
  healing: boolean;
  proteinPerKg: number;
  notes: string[];
}

/** Dépense d'une séance : (MET - 1) × poids × heures. */
const TRAINING_MET: Record<Level, number> = { beginner: 4, intermediate: 5, advanced: 5.5 };
/** Activité hors entraînement (NEAT léger). */
const OFF_ACTIVITY = 1.35;
const GOAL_FACTOR: Record<Goal, { on: number; off: number }> = {
  muscle: { on: 1.1, off: 1.05 },
  strength: { on: 1.05, off: 1.0 },
  fat_loss: { on: 0.8, off: 0.85 },
  fitness: { on: 1.0, off: 1.0 },
};
const PROTEIN_PER_KG: Record<Goal, number> = {
  muscle: 1.8, strength: 1.8, fat_loss: 2.2, fitness: 1.6,
};

function buildTargets(kcal: number, ppk: number, weightKg: number, waterMl: number): DayTargets {
  const proteinG = Math.round(ppk * weightKg);
  const fatG = Math.round(0.9 * weightKg);
  const carbsG = Math.max(0, Math.round((kcal - proteinG * 4 - fatG * 9) / 4));
  return {
    kcal: Math.round(kcal / 10) * 10,
    proteinG,
    carbsG,
    fatG,
    waterMl: Math.round(waterMl / 50) * 50,
  };
}

export function computeNutrition(p: NutritionInputs): NutritionPlan {
  const bmr = computeBMR(p);
  const healing = isHealingMode(p);
  const onLeave = p.healthStatus === 'medical_leave';

  const maintenanceOff = bmr * OFF_ACTIVITY;
  const trainingKcal = onLeave ? 0 : (TRAINING_MET[p.level] - 1) * p.weightKg * (p.durationMin / 60);
  const goal = GOAL_FACTOR[p.goal];
  // En cicatrisation, on évite un déficit marqué : l'organisme a besoin d'énergie pour réparer.
  const floor = healing ? 0.95 : 0;
  const offKcal = maintenanceOff * Math.max(goal.off, floor);
  const onKcal = (maintenanceOff + trainingKcal) * Math.max(goal.on, floor);

  const base = PROTEIN_PER_KG[p.goal];
  const healingTarget = onLeave || hasActiveInjury(p.zones) ? 2.0 : 1.8;
  const proteinPerKg = healing ? Math.max(base, healingTarget) : base;

  const water = (on: boolean): number =>
    35 * p.weightKg + (on ? 500 : 0) + (healing ? 500 : 0);

  const notes: string[] = [];
  if (healing) {
    notes.push(`Mode cicatrisation : protéines à ${proteinPerKg.toFixed(1)} g/kg et hydratation augmentée de 500 ml.`);
    notes.push('Pas de déficit calorique marqué pendant la réparation des tissus.');
  }
  if (onLeave) notes.push('Arrêt médical : les besoins « jour ON » sont alignés sur le repos.');

  return {
    bmr,
    healing,
    proteinPerKg,
    notes,
    on: buildTargets(onKcal, proteinPerKg, p.weightKg, water(true)),
    off: buildTargets(offKcal, proteinPerKg, p.weightKg, water(false)),
  };
}

/* ───────────── Charges ───────────── */

const LEVEL_LOAD: Record<Level, number> = { beginner: 1, intermediate: 1.35, advanced: 1.7 };

function ageLoadFactor(age: number): number {
  if (age <= 40) return 1;
  if (age <= 50) return 0.9;
  if (age <= 60) return 0.8;
  return 0.7;
}

/** Pas de charge réaliste : 2 kg par haltère, 2,5 kg sinon. */
export function loadStep(ex: Exercise): number {
  return ex.equipment.includes('dumbbell') && !ex.equipment.includes('barbell') ? 2 : 2.5;
}

export function roundLoad(kg: number, step = 2.5): number {
  return Math.round(kg / step) * step;
}

/**
 * Charge de départ estimée à partir du poids de corps, du sexe, du niveau et de l'âge.
 * Retourne 0 pour les exercices au poids du corps ou à l'élastique.
 */
export function estimateStartLoad(
  ex: Exercise,
  p: Pick<UserProfile, 'sex' | 'weightKg' | 'age' | 'level'>,
): number {
  if (ex.loadRatio <= 0) return 0;
  const sexFactor =
    p.sex === 'male' ? 1 : ex.movementPattern === 'legs' ? 0.75 : ex.movementPattern === 'core' ? 0.8 : 0.6;
  const raw = ex.loadRatio * p.weightKg * sexFactor * LEVEL_LOAD[p.level] * ageLoadFactor(p.age);
  const step = loadStep(ex);
  return Math.max(step, roundLoad(raw, step));
}

/* ───────────── Classification ───────────── */

const ISOLATION_ANIMS: ReadonlySet<AnimKey> = new Set<AnimKey>([
  'fly', 'lateral_raise', 'rear_delt', 'curl', 'triceps_ext', 'pushdown',
  'leg_extension', 'leg_curl', 'calf_raise',
]);

export function isCompound(ex: Exercise): boolean {
  return ex.movementPattern !== 'core' && !ISOLATION_ANIMS.has(ex.anim);
}

/* ───────────── Repos et deload selon l'âge ───────────── */

export function restSeconds(ex: Exercise, p: Pick<UserProfile, 'age' | 'goal'>): number {
  let base: number;
  if (ex.isometric) base = 45;
  else if (isCompound(ex)) base = p.goal === 'strength' ? 180 : 120;
  else base = p.goal === 'strength' ? 90 : 75;
  if (p.goal === 'fat_loss' || p.goal === 'fitness') base *= 0.9;
  const ageBonus = p.age >= 50 ? 30 : p.age >= 40 ? 15 : 0;
  return Math.round((base + ageBonus) / 5) * 5;
}

export const DELOAD_SET_FACTOR = 0.6;
export const DELOAD_LOAD_FACTOR = 0.9;

export interface DeloadRule {
  everyWeeks: number;
  setFactor: number;
  loadFactor: number;
}

/** Plus l'âge avance, plus les semaines de décharge sont rapprochées. */
export function deloadRule(age: number): DeloadRule {
  const everyWeeks = age < 30 ? 8 : age < 40 ? 6 : age < 50 ? 5 : 4;
  return { everyWeeks, setFactor: DELOAD_SET_FACTOR, loadFactor: DELOAD_LOAD_FACTOR };
}

/** weekNumber : numéro de semaine du programme, à partir de 1. */
export function isDeloadWeek(weekNumber: number, age: number): boolean {
  return weekNumber > 0 && weekNumber % deloadRule(age).everyWeeks === 0;
}

/* ───────────── Reprise progressive ───────────── */

export interface RampState {
  active: boolean;
  /** 0 = protocole terminé */
  week: 0 | 1 | 2;
  factor: number;
  completed: boolean;
}

export const RAMP_WEEK1 = 0.55;
export const RAMP_WEEK2 = 0.75;

export function rampUpState(startISO: string | undefined, todayISO: string): RampState {
  const days = startISO ? Math.max(0, diffDays(startISO, todayISO)) : 0;
  if (days < 7) return { active: true, week: 1, factor: RAMP_WEEK1, completed: false };
  if (days < 14) return { active: true, week: 2, factor: RAMP_WEEK2, completed: false };
  return { active: false, week: 0, factor: 1, completed: true };
}

/* ───────────── Curseur de douleur ───────────── */

export const PAIN_LIMIT = 3;

export interface PainVerdict {
  level: 'ok' | 'watch' | 'stop';
  disable: boolean;
  message: string;
}

export function evaluatePain(level: number): PainVerdict {
  if (level > PAIN_LIMIT) {
    return {
      level: 'stop',
      disable: true,
      message: `Douleur ${level}/10 : exercice désactivé pour cette séance. Passe à autre chose et note-le dans ton journal.`,
    };
  }
  if (level >= 2) {
    return { level: 'watch', disable: false, message: `Douleur ${level}/10 : tolérable, reste sous 3/10 et surveille.` };
  }
  return { level: 'ok', disable: false, message: 'Pas de douleur significative.' };
}
