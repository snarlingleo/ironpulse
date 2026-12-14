/* ───────────── Profil ───────────── */
export type Sex = 'male' | 'female';
/** Un tableau vide correspond à une morphologie « standard ». */
export type MorphologyTrait = 'long_arms' | 'long_femurs' | 'stiff_ankles';
export type Goal = 'muscle' | 'strength' | 'fat_loss' | 'fitness';
export type Level = 'beginner' | 'intermediate' | 'advanced';
export type Environment = 'gym' | 'home' | 'outdoor';
export type HealthStatus = 'active' | 'medical_leave' | 'ramp_up';
export type SessionDuration = 30 | 45 | 60 | 90;
export type DaysPerWeek = 2 | 3 | 4 | 5 | 6;

/* ───────────── Body Map ───────────── */
type SidedZone =
  | 'shoulder' | 'chest' | 'ribs' | 'biceps' | 'triceps' | 'elbow' | 'forearm'
  | 'wrist' | 'glute' | 'hip' | 'quad' | 'hamstring' | 'knee' | 'calf' | 'ankle';

export type BodyZoneId =
  | 'neck' | 'abs' | 'upper_back' | 'lower_back'
  | `${SidedZone}_l` | `${SidedZone}_r`;

/** red = blessure / arrêt, orange = gêne articulaire, green = priorité musculaire */
export type ZoneSeverity = 'red' | 'orange' | 'green';

export interface ZoneMark {
  zone: BodyZoneId;
  severity: ZoneSeverity;
  note?: string;
}

/* ───────────── Exercices / programme ───────────── */
export type MuscleGroup =
  | 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps'
  | 'quads' | 'hamstrings' | 'glutes' | 'calves' | 'core';
export type MovementPattern = 'push' | 'pull' | 'legs' | 'core';

export interface PlannedExercise {
  exerciseId: string;
  sets: number;
  repMin: number;
  repMax: number;
  restSec: number;
  tempo: string;
  /** Charge cible en kg (après application éventuelle du ramp-up). */
  targetLoadKg?: number;
  /** Identifiant de superset antagoniste (exercices partageant le même identifiant). */
  supersetGroup?: string;
  /** Côté à travailler (Cross-Education). */
  side?: 'left' | 'right';
  /** Variante retenue malgré une zone orange : à exécuter avec prudence. */
  caution?: boolean;
}

export interface ProgramDay {
  key: string;
  label: string;
  exercises: PlannedExercise[];
  estimatedMinutes: number;
}

export type SplitType = 'full_body' | 'upper_lower' | 'ppl';

export interface Program {
  id: number;
  name: string;
  createdAt: number;
  split: SplitType;
  days: ProgramDay[];
  /** Facteur de charge de reprise (0.55 / 0.75) ou 1 hors reprise. */
  rampFactor: number;
  isActive: 0 | 1;
}

export interface UserProfile {
  id: number; // toujours 1 (profil unique)
  onboardingDone: boolean;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  morphology: MorphologyTrait[];
  goal: Goal;
  level: Level;
  environment: Environment;
  daysPerWeek: DaysPerWeek;
  durationMin: SessionDuration;
  crowdedMode: boolean;
  zones: ZoneMark[];
  healthStatus: HealthStatus;
  /** Début du protocole de reprise (YYYY-MM-DD) */
  rampUpStart?: string;
  medicalLeaveStart?: string;
  voiceEnabled: boolean;
  createdAt: number;
  updatedAt: number;
}

/* ───────────── Historique ───────────── */
export interface WorkoutSession {
  id: number;
  programId?: number;
  dayKey: string;
  date: string; // YYYY-MM-DD
  startedAt: number;
  endedAt?: number;
  durationSec: number;
  tonnageKg: number;
  rampUp: boolean;
  crowded: boolean;
  note?: string;
}

export interface SetLog {
  id: number;
  sessionId: number;
  exerciseId: string;
  date: string;
  setIndex: number;
  reps: number;
  loadKg: number;
  isWarmup: boolean;
  rpe?: number;
  /** Durée en secondes pour les exercices isométriques. */
  durationSec?: number;
}

export type RecordKind = 'maxLoad' | 'maxReps' | 'est1RM' | 'maxVolume';

export interface PersonalRecord {
  id: number;
  exerciseId: string;
  kind: RecordKind;
  value: number;
  date: string;
  sessionId?: number;
}

export interface PainLog {
  id: number;
  date: string;
  /** 0 à 10 */
  level: number;
  exerciseId?: string;
  zone?: BodyZoneId;
  sessionId?: number;
  note?: string;
}

export interface MachineSetting {
  exerciseId: string;
  note: string;
  updatedAt: number;
}

export interface DailyMetric {
  date: string; // clé primaire YYYY-MM-DD
  weightKg?: number;
  sleep?: number; // 1-5
  energy?: number; // 1-5
  soreness?: number; // 0-10
  steps?: number;
  proteinG: number;
  waterMl: number;
  creatine: boolean;
  mobilityDone: boolean;
  note?: string;
}

export interface StreakState {
  id: number; // toujours 1
  current: number;
  best: number;
  lastTrainingDate?: string;
  /** true pendant un arrêt médical : aucune perte de série. */
  frozen: boolean;
}

export interface ShoppingItem {
  id: string;
  week: string; // lundi de la semaine
  category: string;
  label: string;
  quantity: string;
  checked: boolean;
}

/* ───────────── Sauvegarde ───────────── */
export interface BackupFile {
  app: 'IronPulse';
  schemaVersion: number;
  exportedAt: string;
  data: Record<string, unknown[]>;
}
