import type { Environment, MuscleGroup, ZoneMark, ZoneSeverity } from '../types';
import type { Exercise } from './exerciseTypes';
import { UPPER_EXERCISES } from './exercisesUpper';
import { LOWER_EXERCISES } from './exercisesLower';

export type { Exercise } from './exerciseTypes';

export const EXERCISES: Exercise[] = [...UPPER_EXERCISES, ...LOWER_EXERCISES];

const BY_ID = new Map<string, Exercise>(EXERCISES.map((e) => [e.id, e] as const));

export const MUSCLE_GROUPS: MuscleGroup[] = [
  'chest', 'back', 'shoulders', 'biceps', 'triceps',
  'quads', 'hamstrings', 'glutes', 'calves', 'core',
];

export const MUSCLE_LABEL: Record<MuscleGroup, string> = {
  chest: 'Pectoraux', back: 'Dos', shoulders: 'Épaules', biceps: 'Biceps', triceps: 'Triceps',
  quads: 'Quadriceps', hamstrings: 'Ischio-jambiers', glutes: 'Fessiers', calves: 'Mollets', core: 'Abdos / gainage',
};

export const ENVIRONMENTS: Environment[] = ['gym', 'home', 'outdoor'];

export const ENV_LABEL: Record<Environment, string> = {
  gym: 'Salle', home: 'Maison', outdoor: 'Extérieur',
};

export function getExercise(id: string): Exercise | undefined {
  return BY_ID.get(id);
}

export function requireExercise(id: string): Exercise {
  const e = BY_ID.get(id);
  if (!e) throw new Error(`Exercice introuvable : ${id}`);
  return e;
}

export function filterByEnvironment(env: Environment): Exercise[] {
  return EXERCISES.filter((e) => e.environment.includes(env));
}

/** red = exercice interdit, orange = exercice dégradé (variante à privilégier), null = autorisé. */
export function blockStatus(ex: Exercise, zones: readonly ZoneMark[]): 'red' | 'orange' | null {
  const hit = (sev: ZoneSeverity): boolean =>
    zones.some((z) => z.severity === sev && ex.contraindications.includes(z.zone));
  if (hit('red')) return 'red';
  if (hit('orange')) return 'orange';
  return null;
}

export interface SubstituteOptions {
  environment?: Environment;
  zones?: readonly ZoneMark[];
  limit?: number;
}

/**
 * Variantes équivalentes pour le bouton « Machine occupée ».
 * Priorité aux substituts déclarés, puis aux exercices du même muscle et du même schéma.
 */
export function getSubstitutes(id: string, opts: SubstituteOptions = {}): Exercise[] {
  const { environment, zones = [], limit = 2 } = opts;
  const source = BY_ID.get(id);
  if (!source) return [];
  const usable = (e: Exercise): boolean =>
    e.id !== id &&
    (!environment || e.environment.includes(environment)) &&
    blockStatus(e, zones) !== 'red';

  const declared = source.substitutes
    .map((sid) => BY_ID.get(sid))
    .filter((e): e is Exercise => e !== undefined && usable(e));
  if (declared.length >= limit) return declared.slice(0, limit);

  const taken = new Set(declared.map((e) => e.id));
  const fillers = EXERCISES.filter(
    (e) =>
      usable(e) && !taken.has(e.id) &&
      e.muscleGroup === source.muscleGroup && e.movementPattern === source.movementPattern,
  );
  return [...declared, ...fillers].slice(0, limit);
}

/** Contrôle d’intégrité de la base : renvoie la liste des anomalies (vide = OK). */
export function validateExercises(): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();

  if (EXERCISES.length < 45) problems.push(`Seulement ${EXERCISES.length} exercices (minimum 45).`);

  for (const e of EXERCISES) {
    if (seen.has(e.id)) problems.push(`ID dupliqué : ${e.id}`);
    seen.add(e.id);
    for (const s of e.substitutes) {
      if (s === e.id) problems.push(`${e.id} : se référence lui-même`);
      else if (!BY_ID.has(s)) problems.push(`${e.id} : substitut inconnu « ${s} »`);
    }
    if (e.substitutes.length < 2) problems.push(`${e.id} : moins de 2 substituts`);
    if (e.guide.errors.length < 2) problems.push(`${e.id} : diagnostic d’erreurs incomplet`);
    if (e.environment.length === 0) problems.push(`${e.id} : aucun environnement`);
  }

  for (const g of MUSCLE_GROUPS) {
    for (const env of ENVIRONMENTS) {
      const n = EXERCISES.filter((e) => e.muscleGroup === g && e.environment.includes(env)).length;
      if (n === 0) problems.push(`Aucun exercice « ${MUSCLE_LABEL[g]} » pour l’environnement ${ENV_LABEL[env]}`);
    }
  }
  return problems;
}

if (import.meta.env?.DEV) {
  const problems = validateExercises();
  if (problems.length > 0) console.error('[IronPulse] Base d’exercices incohérente :\n' + problems.join('\n'));
}
