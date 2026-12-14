import type {
  BodyZoneId, Environment, Level, MorphologyTrait, MovementPattern, MuscleGroup,
} from '../types';

export type Equipment =
  | 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' | 'band'
  | 'bench' | 'pullup_bar' | 'rack' | 'parallel_bars' | 'kettlebell' | 'step';

/** Archétypes d’animation SVG (voir ExerciseAnimation.tsx, partie B). */
export type AnimKey =
  | 'lying_press' | 'incline_press' | 'pushup' | 'dip' | 'fly'
  | 'vertical_pull' | 'horizontal_row' | 'seated_row' | 'inverted_row'
  | 'overhead_press' | 'lateral_raise' | 'rear_delt'
  | 'curl' | 'triceps_ext' | 'pushdown'
  | 'squat' | 'lunge' | 'hinge' | 'hip_thrust' | 'leg_extension' | 'leg_curl'
  | 'leg_press' | 'calf_raise' | 'crunch' | 'plank' | 'leg_raise';

export interface ExerciseGuide {
  /** Checklist « 3 secondes avant de pousser » */
  checklist: string[];
  /** Exécution étape par étape */
  steps: string[];
  breathing: string;
  keyPoints: [string, string, string];
  /** Diagnostic d’erreurs : [symptôme ressenti, correction] */
  errors: [string, string][];
}

export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  environment: Environment[];
  equipment: Equipment[];
  level: Level;
  movementPattern: MovementPattern;
  /** Zones du Body Map qui interdisent l’exercice (rouge) ou le dégradent (orange). */
  contraindications: BodyZoneId[];
  /** IDs d’exercices équivalents (même schéma de mouvement). */
  substitutes: string[];
  defaultTempo: string;
  defaultReps: [number, number];
  /**
   * Charge de départ d’un débutant homme, en fraction du poids de corps
   * (charge TOTALE pour une barre/machine, PAR MAIN pour des haltères). 0 = poids du corps.
   */
  loadRatio: number;
  isometric?: boolean;
  unilateral?: boolean;
  anim: AnimKey;
  guide: ExerciseGuide;
  /** Conseils d’adaptation morphologique. */
  morphTips?: Partial<Record<MorphologyTrait, string>>;
}

/** Zones gauche + droite d’une même structure. */
export const both = (base: string): BodyZoneId[] => [
  `${base}_l` as BodyZoneId,
  `${base}_r` as BodyZoneId,
];

export const defineExercise = (e: Exercise): Exercise => e;
