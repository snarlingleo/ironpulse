import type {
  MovementPattern, MuscleGroup, PlannedExercise, Program, ProgramDay, SplitType, UserProfile, ZoneMark,
} from '../types';
import type { Level } from '../types';
import type { Exercise } from '../data/exerciseTypes';
import { EXERCISES, blockStatus, getExercise } from '../data/exercises';
import {
  DELOAD_LOAD_FACTOR, DELOAD_SET_FACTOR, estimateStartLoad, isCompound, loadStep,
  rampUpState, restSeconds, roundLoad,
} from './physiology';
import { todayISO } from './date';

/* ───────────── Types publics ───────────── */

export type CrowdedKit = 'dumbbell' | 'cable';

export interface GenerateOptions {
  today?: string;
  /** Dernière charge connue par exercice (kg), issue de l'historique. */
  loadHistory?: Readonly<Record<string, number>>;
  /** Semaine de décharge : séries ×0,6 et charges ×0,9. */
  deload?: boolean;
}

/* ───────────── Modèles de séances ───────────── */

type Slot = readonly [MuscleGroup, MovementPattern?];
interface DayTemplate { key: string; label: string; slots: readonly Slot[] }

const FB_A: DayTemplate = {
  key: 'fb_a', label: 'Full Body A',
  slots: [['quads'], ['chest', 'push'], ['back', 'pull'], ['hamstrings'], ['shoulders', 'push'], ['biceps'], ['triceps'], ['core'], ['calves'], ['glutes']],
};
const FB_B: DayTemplate = {
  key: 'fb_b', label: 'Full Body B',
  slots: [['hamstrings'], ['back', 'pull'], ['chest', 'push'], ['quads'], ['glutes'], ['shoulders', 'push'], ['triceps'], ['biceps'], ['core'], ['calves']],
};
const FB_C: DayTemplate = {
  key: 'fb_c', label: 'Full Body C',
  slots: [['quads'], ['back', 'pull'], ['shoulders', 'push'], ['glutes'], ['chest', 'push'], ['hamstrings'], ['biceps'], ['core'], ['triceps'], ['calves']],
};

const upper = (key: string, label: string): DayTemplate => ({
  key, label,
  slots: [['chest', 'push'], ['back', 'pull'], ['shoulders', 'push'], ['back', 'pull'], ['chest'], ['biceps'], ['triceps'], ['shoulders'], ['core']],
});
const lower = (key: string, label: string): DayTemplate => ({
  key, label,
  slots: [['quads'], ['hamstrings'], ['glutes'], ['quads'], ['calves'], ['hamstrings'], ['core'], ['glutes'], ['calves']],
});
const push = (key: string, label: string): DayTemplate => ({
  key, label,
  slots: [['chest', 'push'], ['shoulders', 'push'], ['chest'], ['triceps'], ['shoulders'], ['triceps'], ['core']],
});
const pull = (key: string, label: string): DayTemplate => ({
  key, label,
  slots: [['back', 'pull'], ['back', 'pull'], ['shoulders', 'pull'], ['biceps'], ['back'], ['biceps'], ['core']],
});
const legs = (key: string, label: string): DayTemplate => ({
  key, label,
  slots: [['quads'], ['hamstrings'], ['glutes'], ['quads'], ['calves'], ['hamstrings'], ['core'], ['glutes']],
});

export const SPLIT_LABEL: Record<SplitType, string> = {
  full_body: 'Full Body',
  upper_lower: 'Upper / Lower',
  ppl: 'Push / Pull / Legs',
};

export function splitFor(days: number): { split: SplitType; templates: DayTemplate[] } {
  if (days <= 2) return { split: 'full_body', templates: [FB_A, FB_B] };
  if (days === 3) return { split: 'full_body', templates: [FB_A, FB_B, FB_C] };
  if (days === 4) {
    return {
      split: 'upper_lower',
      templates: [upper('upper_a', 'Haut du corps A'), lower('lower_a', 'Bas du corps A'), upper('upper_b', 'Haut du corps B'), lower('lower_b', 'Bas du corps B')],
    };
  }
  const base = [push('push_a', 'Push A'), pull('pull_a', 'Pull A'), legs('legs_a', 'Legs A'), push('push_b', 'Push B'), pull('pull_b', 'Pull B')];
  return { split: 'ppl', templates: days >= 6 ? [...base, legs('legs_b', 'Legs B')] : base };
}

/* ───────────── Contexte de génération ───────────── */

const LEVEL_RANK: Record<Level, number> = { beginner: 0, intermediate: 1, advanced: 2 };

interface Ctx {
  profile: UserProfile;
  zones: readonly ZoneMark[];
  priority: ReadonlySet<MuscleGroup>;
  duration: number;
  superset: boolean;
  rampFactor: number;
  deload: boolean;
  history: Readonly<Record<string, number>>;
  filter?: (ex: Exercise) => boolean;
  fixedSets?: number;
  extraRest?: number;
  loadFactor?: number;
  kit?: CrowdedKit;
}

interface Picked { ex: Exercise; plan: PlannedExercise }

const ZONE_MUSCLE: Readonly<Record<string, MuscleGroup>> = {
  shoulder: 'shoulders', chest: 'chest', biceps: 'biceps', triceps: 'triceps',
  quad: 'quads', hamstring: 'hamstrings', glute: 'glutes', calf: 'calves',
  abs: 'core', upper_back: 'back',
};

const zoneBase = (zone: string): string => zone.replace(/_[lr]$/, '');

function priorityMuscles(zones: readonly ZoneMark[]): Set<MuscleGroup> {
  const out = new Set<MuscleGroup>();
  for (const z of zones) {
    if (z.severity !== 'green') continue;
    const m = ZONE_MUSCLE[zoneBase(z.zone)];
    if (m) out.add(m);
  }
  return out;
}

function currentRampFactor(profile: UserProfile, today: string): number {
  if (profile.healthStatus !== 'ramp_up') return 1;
  const st = rampUpState(profile.rampUpStart, today);
  return st.active ? st.factor : 1;
}

function makeCtx(profile: UserProfile, opts: GenerateOptions, rampFactor: number): Ctx {
  return {
    profile,
    zones: profile.zones,
    priority: priorityMuscles(profile.zones),
    duration: profile.durationMin,
    superset: profile.durationMin <= 45,
    rampFactor,
    deload: opts.deload ?? false,
    history: opts.loadHistory ?? {},
  };
}

/* ───────────── Sélection d'exercices ───────────── */

function score(ex: Exercise, ctx: Ctx, chosen: readonly Picked[], usage: ReadonlyMap<string, number>): number {
  let s = 0;
  if (blockStatus(ex, ctx.zones) === 'orange') s -= 4;
  if (ex.level === ctx.profile.level) s += 1;
  if (isCompound(ex) && !chosen.some((c) => c.ex.muscleGroup === ex.muscleGroup)) s += 2;
  s -= 2 * (usage.get(ex.id) ?? 0);
  if (chosen.some((c) => c.ex.anim === ex.anim)) s -= 1;
  const traits = ctx.profile.morphology;
  if (ex.equipment.includes('barbell') && traits.some((t) => ex.morphTips?.[t] !== undefined)) s -= 2;
  if (ex.environment[0] === ctx.profile.environment) s += 1;
  return s;
}

function pickExercise(
  slot: Slot, ctx: Ctx, chosen: readonly Picked[], usage: ReadonlyMap<string, number>,
): Exercise | undefined {
  const [muscle, pattern] = slot;
  const rank = LEVEL_RANK[ctx.profile.level];
  const taken = new Set(chosen.map((c) => c.ex.id));
  const attempts: ReadonlyArray<readonly [number, boolean]> = [[0, true], [0, false], [1, true], [1, false], [2, false]];

  for (const [slack, usePattern] of attempts) {
    const pool = EXERCISES.filter(
      (ex) =>
        ex.muscleGroup === muscle &&
        !taken.has(ex.id) &&
        ex.environment.includes(ctx.profile.environment) &&
        LEVEL_RANK[ex.level] <= rank + slack &&
        (!usePattern || pattern === undefined || ex.movementPattern === pattern) &&
        blockStatus(ex, ctx.zones) !== 'red' &&
        (ctx.filter ? ctx.filter(ex) : true),
    );
    if (pool.length === 0) continue;
    let best = pool[0];
    let bestScore = score(best, ctx, chosen, usage);
    for (const ex of pool.slice(1)) {
      const sc = score(ex, ctx, chosen, usage);
      if (sc > bestScore) { best = ex; bestScore = sc; }
    }
    return best;
  }
  return undefined;
}

/* ───────────── Volume, charges, repos ───────────── */

function repRange(ex: Exercise, goal: UserProfile['goal'], level: Level, compound: boolean): [number, number] {
  const [lo, hi] = ex.defaultReps;
  if (ex.isometric) return [lo, hi];
  if (goal === 'strength' && compound && ex.loadRatio > 0) return level === 'beginner' ? [5, 8] : [3, 6];
  if (goal === 'fat_loss' || goal === 'fitness') {
    return compound ? [Math.max(lo, 8), Math.max(hi, 12)] : [Math.max(lo, 12), Math.max(hi, 15)];
  }
  return [lo, hi];
}

function planExercise(ex: Exercise, ctx: Ctx): PlannedExercise {
  const { profile } = ctx;
  const compound = isCompound(ex);

  let sets = ex.isometric ? 3 : compound ? (profile.level === 'advanced' ? 4 : 3) : profile.level === 'beginner' ? 2 : 3;
  if (ctx.priority.has(ex.muscleGroup)) sets += 1;
  if (ctx.duration <= 30) sets = Math.max(2, sets - 1);
  if (ctx.deload) sets = Math.max(2, Math.round(sets * DELOAD_SET_FACTOR));
  if (ctx.fixedSets !== undefined) sets = ctx.fixedSets;
  sets = Math.min(5, sets);

  const [repMin, repMax] = repRange(ex, profile.goal, profile.level, compound);

  const known = ctx.history[ex.id];
  let base = known ?? estimateStartLoad(ex, profile);
  if (ctx.kit === 'dumbbell' && ex.equipment.includes('barbell') && known === undefined) base /= 2;
  if (ctx.kit === 'cable' && !ex.equipment.includes('cable')) base = 0;

  const factor = ctx.rampFactor * (ctx.loadFactor ?? 1) * (ctx.deload ? DELOAD_LOAD_FACTOR : 1);
  const step = loadStep(ex);
  const load = base > 0 ? Math.max(step, roundLoad(base * factor, step)) : undefined;

  return {
    exerciseId: ex.id,
    sets,
    repMin,
    repMax,
    restSec: restSeconds(ex, profile) + (ctx.extraRest ?? 0),
    tempo: ex.defaultTempo,
    ...(load !== undefined ? { targetLoadKg: load } : {}),
    ...(blockStatus(ex, ctx.zones) === 'orange' ? { caution: true } : {}),
  };
}

/* ───────────── Durée estimée ───────────── */

const WARMUP_SEC = 300;
const SET_WORK_SEC = 40;
const TRANSITION_SEC = 30;

function workSeconds(ex: Exercise | undefined, p: PlannedExercise): number {
  // Isométrie : durée de maintien + 5 s de compte à rebours de préparation + 5 s de placement.
  return ex?.isometric ? (p.repMin + p.repMax) / 2 + 10 : SET_WORK_SEC;
}

export function estimateMinutes(plan: readonly PlannedExercise[]): number {
  let sec = WARMUP_SEC;
  const groups = new Map<string, PlannedExercise[]>();
  for (const p of plan) {
    if (p.supersetGroup) {
      const arr = groups.get(p.supersetGroup) ?? [];
      arr.push(p);
      groups.set(p.supersetGroup, arr);
    } else {
      sec += p.sets * (workSeconds(getExercise(p.exerciseId), p) + p.restSec) + TRANSITION_SEC;
    }
  }
  for (const members of groups.values()) {
    const rounds = Math.max(...members.map((m) => m.sets));
    const work = members.reduce((acc, m) => acc + workSeconds(getExercise(m.exerciseId), m), 0);
    const rest = Math.max(...members.map((m) => m.restSec));
    sec += rounds * (work + rest) + TRANSITION_SEC * members.length;
  }
  return Math.ceil(sec / 60);
}

/* ───────────── Supersets antagonistes ───────────── */

const ANTAGONISTS: ReadonlySet<string> = new Set([
  'back|chest', 'back|shoulders', 'biceps|triceps', 'hamstrings|quads', 'calves|core',
]);

function areAntagonists(a: MuscleGroup, b: MuscleGroup): boolean {
  return ANTAGONISTS.has([a, b].sort().join('|'));
}

function applySupersets(items: readonly Picked[]): Picked[] {
  const partner = new Map<number, number>();
  for (let i = 0; i < items.length; i++) {
    if (partner.has(i)) continue;
    for (let j = i + 1; j < items.length; j++) {
      if (partner.has(j)) continue;
      if (areAntagonists(items[i].ex.muscleGroup, items[j].ex.muscleGroup)) {
        partner.set(i, j);
        partner.set(j, i);
        break;
      }
    }
  }
  const out: Picked[] = [];
  const emitted = new Set<number>();
  let group = 0;
  items.forEach((item, i) => {
    if (emitted.has(i)) return;
    const j = partner.get(i);
    if (j === undefined) {
      out.push(item);
      emitted.add(i);
      return;
    }
    group += 1;
    const gid = `ss${group}`;
    const other = items[j];
    const sets = Math.max(item.plan.sets, other.plan.sets);
    out.push(
      { ex: item.ex, plan: { ...item.plan, sets, supersetGroup: gid } },
      { ex: other.ex, plan: { ...other.plan, sets, supersetGroup: gid } },
    );
    emitted.add(i);
    emitted.add(j);
  });
  return out;
}

/* ───────────── Construction d'une journée ───────────── */

function buildDay(tpl: DayTemplate, ctx: Ctx, usage: Map<string, number>): ProgramDay {
  const picked: Picked[] = [];
  for (const slot of tpl.slots) {
    const ex = pickExercise(slot, ctx, picked, usage);
    if (ex) picked.push({ ex, plan: planExercise(ex, ctx) });
  }

  const arrange = (list: Picked[]): Picked[] => (ctx.superset ? applySupersets(list) : list);
  const minKeep = Math.min(3, picked.length);
  let best = arrange(picked.slice(0, minKeep));
  for (let n = picked.length; n >= minKeep; n--) {
    const arranged = arrange(picked.slice(0, n));
    if (estimateMinutes(arranged.map((p) => p.plan)) <= ctx.duration) {
      best = arranged;
      break;
    }
  }

  for (const p of best) usage.set(p.ex.id, (usage.get(p.ex.id) ?? 0) + 1);
  const exercises = best.map((p) => p.plan);
  return { key: tpl.key, label: tpl.label, exercises, estimatedMinutes: estimateMinutes(exercises) };
}

/* ───────────── API : programme complet ───────────── */

export function generateProgram(profile: UserProfile, opts: GenerateOptions = {}): Omit<Program, 'id'> {
  const today = opts.today ?? todayISO();
  const rampFactor = currentRampFactor(profile, today);
  const { split, templates } = splitFor(profile.daysPerWeek);
  const ctx = makeCtx(profile, opts, rampFactor);
  const usage = new Map<string, number>();
  const days = templates.map((t) => buildDay(t, ctx, usage));
  return {
    name: `${SPLIT_LABEL[split]} · ${profile.daysPerWeek} j · ${profile.durationMin} min`,
    createdAt: Date.now(),
    split,
    days,
    rampFactor,
    isActive: 1,
  };
}

/* ───────────── API : Salle bondée / Coin unique ───────────── */

export const CROWDED_IDS: Readonly<Record<CrowdedKit, ReadonlySet<string>>> = {
  dumbbell: new Set([
    'goblet_squat', 'walking_lunge', 'single_leg_rdl', 'romanian_deadlift', 'one_arm_db_row',
    'db_curl', 'hammer_curl', 'lateral_raise', 'overhead_db_extension', 'db_shoulder_press',
    'glute_bridge', 'standing_calf_raise', 'pushup', 'plank', 'side_plank', 'dead_bug',
  ]),
  cable: new Set([
    'cable_fly', 'lat_pulldown', 'seated_cable_row', 'face_pull', 'triceps_pushdown',
    'cable_kickback', 'cable_crunch', 'pushup', 'goblet_squat', 'walking_lunge', 'glute_bridge',
    'single_leg_calf_raise', 'single_leg_rdl', 'plank', 'side_plank', 'dead_bug',
  ]),
};

/** Régénère en 1 clic la séance du jour avec une seule paire d'haltères ou une seule poulie. */
export function regenerateDay(
  profile: UserProfile, dayKey: string, kit: CrowdedKit, opts: GenerateOptions = {},
): ProgramDay | undefined {
  const tpl = splitFor(profile.daysPerWeek).templates.find((t) => t.key === dayKey);
  if (!tpl) return undefined;
  const today = opts.today ?? todayISO();
  const allowed = CROWDED_IDS[kit];
  const ctx: Ctx = {
    ...makeCtx(profile, opts, currentRampFactor(profile, today)),
    kit,
    filter: (ex) => allowed.has(ex.id),
  };
  const day = buildDay(tpl, ctx, new Map());
  return { ...day, label: `${tpl.label} · Coin unique (${kit === 'dumbbell' ? 'haltères' : 'poulie'})` };
}

/* ───────────── API : convalescence ───────────── */

const hasThoracicRed = (zones: readonly ZoneMark[]): boolean =>
  zones.some((z) => z.severity === 'red' && ['ribs', 'chest'].includes(zoneBase(z.zone)));

/** Séance isolée bas du corps, sans pression thoracique si côtes ou pectoraux sont atteints. */
export function generateRecoverySession(profile: UserProfile, opts: GenerateOptions = {}): ProgramDay {
  const thoracic = hasThoracicRed(profile.zones);
  const ctx: Ctx = {
    ...makeCtx(profile, opts, 1),
    superset: false,
    fixedSets: 2,
    extraRest: 30,
    loadFactor: 0.6,
    filter: (ex) =>
      ex.level !== 'advanced' &&
      !ex.equipment.includes('barbell') &&
      (ex.movementPattern === 'legs' || (ex.movementPattern === 'core' && !thoracic)) &&
      !(thoracic && ex.contraindications.some((z) => z.startsWith('ribs') || z.startsWith('chest'))),
  };
  const tpl: DayTemplate = {
    key: 'recovery_lower',
    label: 'Reprise douce · bas du corps',
    slots: [['quads'], ['hamstrings'], ['glutes'], ['calves'], ['quads'], ['core']],
  };
  return buildDay(tpl, ctx, new Map());
}

const UPPER_BASES: ReadonlySet<string> = new Set(['shoulder', 'chest', 'ribs', 'biceps', 'triceps', 'elbow', 'forearm', 'wrist']);
const LIMB_BASES: ReadonlySet<string> = new Set(['shoulder', 'biceps', 'triceps', 'elbow', 'forearm', 'wrist']);
const CROSS_GROUPS: ReadonlySet<MuscleGroup> = new Set<MuscleGroup>(['back', 'shoulders', 'biceps', 'triceps']);

function injuredUpperSide(zones: readonly ZoneMark[]): 'l' | 'r' | null {
  const sides = new Set<string>();
  for (const z of zones) {
    if (z.severity !== 'red') continue;
    const m = /_([lr])$/.exec(z.zone);
    if (m && UPPER_BASES.has(zoneBase(z.zone))) sides.add(m[1]);
  }
  if (sides.size !== 1) return null;
  return sides.has('l') ? 'l' : 'r';
}

/**
 * Cross-Education : travail unilatéral doux du côté sain.
 * Retourne null si la blessure n'est pas latéralisée sur le haut du corps.
 */
export function generateCrossEducationSession(profile: UserProfile, opts: GenerateOptions = {}): ProgramDay | null {
  const injured = injuredUpperSide(profile.zones);
  if (injured === null) return null;
  const side: 'left' | 'right' = injured === 'l' ? 'right' : 'left';

  // Les zones de membre du côté blessé n'interdisent pas le travail du côté sain.
  const effective = profile.zones.filter(
    (z) => !(z.severity === 'red' && z.zone.endsWith(`_${injured}`) && LIMB_BASES.has(zoneBase(z.zone))),
  );
  const ctx: Ctx = {
    ...makeCtx(profile, opts, 1),
    zones: effective,
    superset: false,
    loadFactor: 0.8,
    filter: (ex) =>
      CROSS_GROUPS.has(ex.muscleGroup) &&
      ex.equipment.some((e) => e === 'dumbbell' || e === 'band' || e === 'cable'),
  };
  const tpl: DayTemplate = {
    key: 'cross_education',
    label: `Cross-Education · côté ${side === 'right' ? 'droit' : 'gauche'} sain`,
    slots: [['back', 'pull'], ['shoulders'], ['biceps'], ['triceps'], ['back']],
  };
  const day = buildDay(tpl, ctx, new Map());
  return { ...day, exercises: day.exercises.map((e) => ({ ...e, side })) };
}
