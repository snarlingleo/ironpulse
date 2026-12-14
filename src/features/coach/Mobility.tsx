import { useCallback, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2 } from 'lucide-react';
import { ROUTINES, type MobStep, type Routine } from '../../data/mobility';
import { getExercise } from '../../data/exercises';
import { db, getActiveProgram, upsertDailyMetric } from '../../db/db';
import { todayISO } from '../../utils/date';
import type { MuscleGroup, ProgramDay, UserProfile } from '../../types';
import { PhaseTimer, type Phase } from '../workout/PhaseTimer';

const UPPER: ReadonlySet<MuscleGroup> = new Set<MuscleGroup>(['chest', 'back', 'shoulders', 'biceps', 'triceps']);
const LOWER: ReadonlySet<MuscleGroup> = new Set<MuscleGroup>(['quads', 'hamstrings', 'glutes', 'calves']);

function warmupFor(day: ProgramDay | undefined): string | null {
  if (!day) return null;
  const groups = day.exercises.map((e) => getExercise(e.exerciseId)?.muscleGroup).filter((g): g is MuscleGroup => g !== undefined);
  const up = groups.some((g) => UPPER.has(g));
  const low = groups.some((g) => LOWER.has(g));
  if (up && low) return 'warm_full';
  return up ? 'warm_upper' : low ? 'warm_lower' : 'warm_full';
}

function usableSteps(r: Routine, profile: UserProfile): MobStep[] {
  const red = new Set(profile.zones.filter((z) => z.severity === 'red').map((z) => z.zone));
  return r.steps.filter((s) => !(s.zones ?? []).some((z) => red.has(z)));
}

export function Mobility({ profile }: { profile: UserProfile }) {
  const today = todayISO();
  const data = useLiveQuery(async () => ({
    program: (await getActiveProgram()) ?? null,
    sessions: await db.sessions.count(),
    done: (await db.dailyMetrics.get(today))?.mobilityDone ?? false,
  }), [today]);
  const [openId, setOpenId] = useState<string | null>(null);

  const onLeave = profile.healthStatus === 'medical_leave';
  const day = data?.program ? data.program.days[data.sessions % data.program.days.length] : undefined;
  const recommended = onLeave ? 'warm_lower' : warmupFor(day);

  const list = useMemo<Routine[]>(
    () => ROUTINES.filter((r) => (r.kind === 'offday' ? true : onLeave ? r.id === 'warm_lower' : r.id === recommended)),
    [onLeave, recommended],
  );
  const open = list.find((r) => r.id === openId);
  const markDone = useCallback((): void => { void upsertDailyMetric(today, { mobilityDone: true }); }, [today]);

  if (open) {
    const steps = usableSteps(open, profile);
    const phases: Phase[] = [
      { label: 'Prépare-toi', sec: 5, kind: 'prep' },
      ...steps.map((s): Phase => ({ label: s.name, sec: s.sec, kind: 'work' })),
    ];
    return (
      <div className="space-y-4">
        <button type="button" className="btn-ghost" onClick={() => setOpenId(null)}>← Retour aux routines</button>
        <div className="card space-y-3">
          <h2 className="text-lg font-bold">{open.title}</h2>
          <p className="text-sm text-white/70">{open.intro}</p>
          {steps.length < open.steps.length && (
            <p className="text-xs text-gene">{open.steps.length - steps.length} mouvement(s) retiré(s) selon ta Body Map.</p>
          )}
          <PhaseTimer key={open.id} phases={phases} voice={profile.voiceEnabled} onFinish={markDone} />
        </div>
        <ol className="space-y-2">
          {steps.map((s, k) => (
            <li key={s.name} className="rounded-2xl bg-ink-800 p-3 text-sm">
              <span className="font-semibold">{k + 1}. {s.name}</span> <span className="text-white/50">· {s.sec} s</span>
              <p className="text-white/70">{s.cue}</p>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {data?.done && (
        <p className="flex items-center gap-2 rounded-2xl bg-pulse-soft p-3 text-sm"><CheckCircle2 size={18} />Mobilité du jour faite.</p>
      )}
      {list.map((r) => {
        const steps = usableSteps(r, profile);
        const total = Math.ceil((steps.reduce((a, s) => a + s.sec, 0) + 5) / 60);
        return (
          <button
            key={r.id} type="button" onClick={() => setOpenId(r.id)}
            className="card w-full space-y-1 text-left active:scale-[0.99]"
          >
            <span className="flex items-center justify-between">
              <span className="font-bold">{r.title}</span>
              <span className="chip">≈ {total} min</span>
            </span>
            {r.id === recommended && <span className="chip text-pulse">Recommandé pour ta séance du jour</span>}
            <span className="block text-sm text-white/70">{r.intro}</span>
          </button>
        );
      })}
      <p className="text-xs text-white/50">Ces routines ne remplacent pas un avis médical. Arrête-toi à la moindre douleur vive.</p>
    </div>
  );
}
