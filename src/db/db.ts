import Dexie, { type EntityTable } from 'dexie';
import type {
  DailyMetric,
  MachineSetting,
  PainLog,
  PersonalRecord,
  Program,
  SetLog,
  ShoppingItem,
  StreakState,
  UserProfile,
  WorkoutSession,
} from '../types';

export const DB_SCHEMA_VERSION = 1;

export type IronPulseDB = Dexie & {
  profile: EntityTable<UserProfile, 'id'>;
  programs: EntityTable<Program, 'id'>;
  sessions: EntityTable<WorkoutSession, 'id'>;
  sets: EntityTable<SetLog, 'id'>;
  records: EntityTable<PersonalRecord, 'id'>;
  painLogs: EntityTable<PainLog, 'id'>;
  machineSettings: EntityTable<MachineSetting, 'exerciseId'>;
  dailyMetrics: EntityTable<DailyMetric, 'date'>;
  streak: EntityTable<StreakState, 'id'>;
  shopping: EntityTable<ShoppingItem, 'id'>;
};

export const db = new Dexie('IronPulseDB') as IronPulseDB;

db.version(DB_SCHEMA_VERSION).stores({
  profile: 'id',
  programs: '++id, createdAt',
  sessions: '++id, date, programId',
  sets: '++id, sessionId, exerciseId, date, [exerciseId+date]',
  records: '++id, exerciseId, date, kind, [exerciseId+kind]',
  painLogs: '++id, date, exerciseId, zone',
  machineSettings: 'exerciseId',
  dailyMetrics: 'date',
  streak: 'id',
  shopping: 'id, week',
});

/* ───────────── Helpers ───────────── */

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage && navigator.storage.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    /* non bloquant */
  }
  return false;
}

export async function getProfile(): Promise<UserProfile | undefined> {
  return db.profile.get(1);
}

export async function saveProfile(profile: Omit<UserProfile, 'id' | 'updatedAt'>): Promise<void> {
  await db.profile.put({ ...profile, id: 1, updatedAt: Date.now() });
}

export async function patchProfile(patch: Partial<Omit<UserProfile, 'id'>>): Promise<void> {
  await db.profile.update(1, { ...patch, updatedAt: Date.now() });
}

export async function getActiveProgram(): Promise<Program | undefined> {
  const all = await db.programs.orderBy('createdAt').reverse().toArray();
  return all.find((p) => p.isActive === 1);
}

/** Séries de la dernière séance où l'exercice a été réalisé (hors échauffement). */
export async function getLastPerformance(exerciseId: string): Promise<SetLog[]> {
  const rows = await db.sets.where('exerciseId').equals(exerciseId).toArray();
  const work = rows.filter((s) => !s.isWarmup);
  if (work.length === 0) return [];
  const lastSession = Math.max(...work.map((s) => s.sessionId));
  return work.filter((s) => s.sessionId === lastSession).sort((a, b) => a.setIndex - b.setIndex);
}

export async function getStreak(): Promise<StreakState> {
  const existing = await db.streak.get(1);
  if (existing) return existing;
  const fresh: StreakState = { id: 1, current: 0, best: 0, frozen: false };
  await db.streak.put(fresh);
  return fresh;
}

export async function upsertDailyMetric(
  date: string,
  patch: Partial<Omit<DailyMetric, 'date'>>,
): Promise<void> {
  const current = await db.dailyMetrics.get(date);
  const base: DailyMetric = current ?? {
    date,
    proteinG: 0,
    waterMl: 0,
    creatine: false,
    mobilityDone: false,
  };
  await db.dailyMetrics.put({ ...base, ...patch, date });
}

export async function resetDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  });
}
