import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, Check, Repeat, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { ExerciseAnimation } from '../../components/ExerciseAnimation';
import type { Exercise } from '../../data/exerciseTypes';
import { getExercise, getSubstitutes } from '../../data/exercises';
import { db, getLastPerformance, patchProfile } from '../../db/db';
import { estimateStartLoad, evaluatePain, isCompound, loadStep, roundLoad } from '../../utils/physiology';
import { todayISO } from '../../utils/date';
import { fmt, speak, vibrate } from '../../utils/feedback';
import { recordTraining } from '../../utils/streak';
import { useWakeLock } from '../../hooks/useWakeLock';
import { clearDraft, saveDraft, type LiveDraft } from '../../utils/draft';
import {
  est1RM, suggestOverload, warmupSets, type Suggestion,
} from '../../utils/workoutMath';
import type { PlannedExercise, ProgramDay, RecordKind, SetLog, UserProfile } from '../../types';
import { PhaseTimer, type Phase } from './PhaseTimer';
import { PlateCalc } from './PlateCalc';
import { Stepper } from './Stepper';

/* ───────────── Types internes ───────────── */
interface SetState { reps: number; load: number; done: boolean }
interface Step { i: number; s: number }
interface RestState { end: number; total: number; label: string }
interface PainEntry { level: number; exerciseId: string }
interface PrItem { name: string; kind: RecordKind; value: number }
interface Summary { tonnage: number; durationSec: number; sets: number; prs: PrItem[] }

const PR_LABEL: Record<RecordKind, string> = {
  maxLoad: 'Charge max', maxReps: 'Reps max', est1RM: '1RM estimé', maxVolume: 'Volume de séance',
};

function initialSets(p: PlannedExercise): SetState[] {
  const iso = getExercise(p.exerciseId)?.isometric === true;
  return Array.from({ length: p.sets }, () => ({ reps: iso ? p.repMin : p.repMax, load: p.targetLoadKg ?? 0, done: false }));
}

/** Ordre d'exécution : les supersets alternent A1, B1, A2, B2… */
function buildSteps(plan: readonly PlannedExercise[]): Step[] {
  const out: Step[] = [];
  const seen = new Set<number>();
  plan.forEach((p, i) => {
    if (seen.has(i)) return;
    seen.add(i);
    if (p.supersetGroup) {
      const j = plan.findIndex((q, k) => k > i && q.supersetGroup === p.supersetGroup);
      if (j >= 0) {
        seen.add(j);
        const rounds = Math.max(p.sets, plan[j].sets);
        for (let s = 0; s < rounds; s++) {
          if (s < p.sets) out.push({ i, s });
          if (s < plan[j].sets) out.push({ i: j, s });
        }
        return;
      }
    }
    for (let s = 0; s < p.sets; s++) out.push({ i, s });
  });
  return out;
}

function lastLabel(last: SetLog[] | undefined, iso: boolean): string {
  if (!last || last.length === 0) return 'Première fois : pas d’historique.';
  const u = iso ? ' s' : '';
  const l = (x: number): string => (x > 0 ? ` @ ${fmt(x)}kg` : '');
  const f = last[0];
  const same = last.every((s) => s.reps === f.reps && s.loadKg === f.loadKg);
  return same
    ? `Dernière fois : ${last.length}x${f.reps}${u}${l(f.loadKg)}`
    : `Dernière fois : ${last.map((s) => `${s.reps}${u}${l(s.loadKg)}`).join(' · ')}`;
}

/* ───────────── Sous-composants ───────────── */
function RestTimer({ rest, voice, onAdd, onDone }: {
  rest: RestState; voice: boolean; onAdd: () => void; onDone: () => void;
}) {
  const [left, setLeft] = useState(() => Math.max(0, rest.end - Date.now()));

  useEffect(() => {
    const t = window.setInterval(() => {
      const rem = rest.end - Date.now();
      if (rem <= 0) {
        window.clearInterval(t);
        vibrate([300, 120, 300]);
        if (voice) speak(rest.label);
        onDone();
      } else {
        setLeft(rem);
      }
    }, 250);
    return () => window.clearInterval(t);
  }, [rest.end, rest.label, voice, onDone]);

  const pct = Math.min(100, Math.round((left / (rest.total * 1000)) * 100));
  return (
    <div className="card sticky top-0 z-10 space-y-2 border-pulse">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-pulse">Repos</span>
        <span className="text-3xl font-extrabold tabular-nums">{Math.ceil(left / 1000)} s</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-ink-700">
        <div className="h-full bg-pulse" style={{ width: `${pct}%` }} />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-ghost" onClick={onAdd}>+15 s</button>
        <button type="button" className="btn-ghost" onClick={onDone}><SkipForward size={18} />Passer</button>
      </div>
    </div>
  );
}

function PainPanel({ name, onSubmit, onCancel }: {
  name: string; onSubmit: (level: number) => void; onCancel: () => void;
}) {
  const [level, setLevel] = useState(0);
  const verdict = evaluatePain(level);
  return (
    <div className="card space-y-3 border-gene">
      <p className="font-bold">Douleur pendant « {name} » ?</p>
      <input
        type="range" min={0} max={10} step={1} value={level}
        onChange={(e) => setLevel(Number(e.target.value))}
        className="h-10 w-full accent-[#c6f432]"
        aria-label="Niveau de douleur de 0 à 10"
      />
      <p className="text-center text-3xl font-extrabold">{level}/10</p>
      <p className={`text-sm ${verdict.level === 'stop' ? 'text-injury' : verdict.level === 'watch' ? 'text-gene' : 'text-white/70'}`}>
        {verdict.message}
      </p>
      <div className="grid grid-cols-[auto_1fr] gap-2">
        <button type="button" className="btn-ghost" onClick={onCancel}>Annuler</button>
        <button type="button" className="btn-primary" onClick={() => onSubmit(level)}>Enregistrer</button>
      </div>
    </div>
  );
}

function SetRow({ index, st, active, iso, showLoad, step, onEdit, onValidate }: {
  index: number; st: SetState; active: boolean; iso: boolean; showLoad: boolean; step: number;
  onEdit: (patch: Partial<SetState>) => void; onValidate: () => void;
}) {
  const startX = useRef(0);
  return (
    <div
      onTouchStart={(e) => {
        const t = e.touches.item(0);
        if (t) startX.current = t.clientX;
      }}
      onTouchEnd={(e) => {
        const t = e.changedTouches.item(0);
        if (active && t && t.clientX - startX.current > 70) onValidate();
      }}
      className={`rounded-2xl border p-3 ${
        st.done ? 'border-priority/50 bg-priority/10' : active ? 'border-pulse bg-ink-800' : 'border-ink-700 bg-ink-900 opacity-70'
      }`}
    >
      <div className="mb-2 flex items-center justify-between text-xs text-white/60">
        <span className="font-semibold">Série {index + 1}</span>
        {active && <span>Glisse vers la droite pour valider →</span>}
        {st.done && <span className="text-priority">Validée</span>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Stepper value={st.reps} step={iso ? 5 : 1} min={1} unit={iso ? 's' : 'reps'} onChange={(reps) => onEdit({ reps })} />
        {showLoad && <Stepper value={st.load} step={step} min={0} unit="kg" onChange={(load) => onEdit({ load })} />}
        <button
          type="button"
          aria-label={`Valider la série ${index + 1}`}
          disabled={!active}
          onClick={onValidate}
          className="btn-primary h-14 w-14 px-0"
        >
          <Check size={26} />
        </button>
      </div>
    </div>
  );
}

interface CardProps {
  ex: Exercise;
  plan: PlannedExercise;
  rows: SetState[];
  currentSet: number;
  rampFactor: number;
  voice: boolean;
  alternatives: Exercise[];
  canSwap: boolean;
  onEdit: (s: number, patch: Partial<SetState>) => void;
  onValidate: () => void;
  onPrefill: () => void;
  onSwap: (id: string) => void;
  onPain: () => void;
  onApply: (sg: Suggestion) => void;
}

function ExerciseCard(p: CardProps) {
  const { ex, plan, rows, currentSet } = p;
  const last = useLiveQuery(() => getLastPerformance(ex.id), [ex.id]);
  const memo = useLiveQuery(() => db.machineSettings.get(ex.id), [ex.id]);
  const [note, setNote] = useState('');
  const [panel, setPanel] = useState<'' | 'anim' | 'plates' | 'warm' | 'busy'>('');
  const savedNote = memo?.note ?? '';
  useEffect(() => setNote(savedNote), [savedNote, ex.id]);

  const curReps = rows[currentSet]?.reps ?? plan.repMin;
  const curLoad = rows[currentSet]?.load ?? 0;
  const isoPhases = useMemo<Phase[]>(
    () => [{ label: 'Prépare-toi', sec: 5, kind: 'prep' }, { label: 'Tiens la position', sec: curReps, kind: 'work' }],
    [curReps],
  );

  const suggestion =
    p.rampFactor < 1 || !last ? null : suggestOverload(ex, last, plan.repMin, plan.repMax);
  const barbell = ex.equipment.includes('barbell');
  const warm = isCompound(ex) && curLoad >= 20 ? warmupSets(curLoad, { bar: barbell ? 20 : 0, step: loadStep(ex) }) : [];
  const toggle = (k: 'anim' | 'plates' | 'warm' | 'busy'): void => setPanel(panel === k ? '' : k);
  const showLoad = ex.loadRatio > 0 || rows.some((r) => r.load > 0);

  return (
    <div className="card space-y-3">
      <div>
        <h2 className="text-xl font-bold">{ex.name}</h2>
        <p className="text-sm text-white/60">
          {plan.sets} × {plan.repMin}–{plan.repMax}{ex.isometric ? ' s' : ''} · tempo {plan.tempo} · repos {plan.restSec} s
        </p>
        <p className="mt-1 text-sm font-semibold text-pulse">{lastLabel(last, ex.isometric === true)}</p>
        {plan.caution && (
          <p className="mt-1 flex items-center gap-1 text-xs text-gene"><AlertTriangle size={14} />Zone sensible : reste prudent et sous 3/10 de douleur.</p>
        )}
        {plan.side && <p className="mt-1 text-xs text-white/70">Côté {plan.side === 'right' ? 'droit' : 'gauche'} uniquement.</p>}
      </div>

      {suggestion && (
        <button type="button" className="btn-ghost w-full justify-between border-pulse text-pulse" onClick={() => p.onApply(suggestion)}>
          <span>Surcharge conseillée : {suggestion.label}</span>
          <span className="text-xs">Appliquer</span>
        </button>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-ghost text-sm" onClick={p.onPrefill}>Tout pré-remplir</button>
        <button type="button" className="btn-ghost text-sm" onClick={p.onPain}>Douleur ?</button>
      </div>

      <ul className="space-y-2">
        {rows.map((st, s) => (
          <li key={s}>
            <SetRow
              index={s} st={st} active={s === currentSet} iso={ex.isometric === true}
              showLoad={showLoad} step={loadStep(ex)}
              onEdit={(patch) => p.onEdit(s, patch)} onValidate={p.onValidate}
            />
          </li>
        ))}
      </ul>

      {ex.isometric && (
        <div className="rounded-2xl bg-ink-800 p-3">
          <PhaseTimer key={`${ex.id}-${currentSet}-${curReps}`} phases={isoPhases} voice={p.voice} onFinish={p.onValidate} />
        </div>
      )}

      <div className="grid grid-cols-4 gap-2 text-xs">
        <button type="button" className="btn-ghost min-h-0 px-1 py-3" onClick={() => toggle('anim')}>Démo</button>
        <button type="button" className="btn-ghost min-h-0 px-1 py-3" disabled={!barbell || curLoad <= 0} onClick={() => toggle('plates')}>Disques</button>
        <button type="button" className="btn-ghost min-h-0 px-1 py-3" disabled={warm.length === 0} onClick={() => toggle('warm')}>Échauffement</button>
        <button type="button" className="btn-ghost min-h-0 px-1 py-3" disabled={!p.canSwap} onClick={() => toggle('busy')}>
          <Repeat size={14} />Occupée
        </button>
      </div>

      {panel === 'anim' && <ExerciseAnimation exerciseId={ex.id} />}
      {panel === 'plates' && barbell && curLoad > 0 && <PlateCalc target={curLoad} />}
      {panel === 'warm' && (
        <ul className="space-y-1 rounded-2xl bg-ink-800 p-3 text-sm">
          {warm.map((w, k) => (
            <li key={k}>Série {k + 1} : {w.reps} reps @ {fmt(w.loadKg)} kg</li>
          ))}
          <li className="font-semibold text-pulse">Puis séries de travail @ {fmt(curLoad)} kg</li>
        </ul>
      )}
      {panel === 'busy' && (
        <div className="space-y-2">
          <p className="text-sm text-white/70">Variantes équivalentes :</p>
          {p.alternatives.length === 0 && <p className="text-sm text-white/50">Aucune variante disponible.</p>}
          {p.alternatives.map((a) => (
            <button key={a.id} type="button" className="btn-ghost w-full" onClick={() => { p.onSwap(a.id); setPanel(''); }}>
              {a.name}
            </button>
          ))}
        </div>
      )}

      <div>
        <label className="mb-1 block text-xs text-white/60" htmlFor={`memo-${ex.id}`}>Mémo machine (ex. « Siège cran 4 »)</label>
        <input
          id={`memo-${ex.id}`}
          className="field"
          value={note}
          placeholder="Réglage à retenir"
          onChange={(e) => setNote(e.target.value)}
          onBlur={() => {
            if (note !== savedNote) void db.machineSettings.put({ exerciseId: ex.id, note, updatedAt: Date.now() });
          }}
        />
      </div>
    </div>
  );
}

/* ───────────── Séance ───────────── */
export interface LiveSessionProps {
  profile: UserProfile;
  day: ProgramDay;
  crowded: boolean;
  rampFactor: number;
  resume?: LiveDraft | null;
  onExit: () => void;
}

export function LiveSession({ profile, day, crowded, rampFactor, resume, onExit }: LiveSessionProps) {
  const plan = day.exercises;
  const [ids, setIds] = useState<string[]>(() => resume?.ids ?? plan.map((p) => p.exerciseId));
  const [sets, setSets] = useState<SetState[][]>(() => resume?.sets ?? plan.map(initialSets));
  const [disabled, setDisabled] = useState<number[]>(() => resume?.disabled ?? []);
  const [rest, setRest] = useState<RestState | null>(null);
  const [painFor, setPainFor] = useState<number | null>(null);
  const [pains, setPains] = useState<PainEntry[]>(() => resume?.pains ?? []);
  const [alertMsg, setAlertMsg] = useState('');
  const [voice, setVoice] = useState(profile.voiceEnabled);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [saving, setSaving] = useState(false);
  const startedAt = useRef(resume?.startedAt ?? Date.now());
  const wake = useWakeLock(summary === null);
  const steps = useMemo(() => buildSteps(plan), [plan]);

  const current = steps.findIndex((st) => !disabled.includes(st.i) && !sets[st.i][st.s].done);
  const cur = current >= 0 ? steps[current] : null;
  const clearRest = useCallback(() => setRest(null), []);
    useEffect(() => {
    if (summary) return;
    saveDraft({ day, crowded, rampFactor, startedAt: startedAt.current, ids, sets, disabled, pains });
  }, [day, crowded, rampFactor, ids, sets, disabled, pains, summary]);

  const describe = (i: number, s: number, from: SetState[][]): string => {
    const st = from[i][s];
    const iso = getExercise(ids[i])?.isometric === true;
    return `Repos terminé, prochaine série : ${st.reps} ${iso ? 'secondes' : 'reps'}${st.load > 0 ? ` à ${fmt(st.load)} kilos` : ''}`;
  };

  const edit = (i: number, s: number, patch: Partial<SetState>): void =>
    setSets((prev) => prev.map((row, k) => (k === i ? row.map((st, x) => (x === s ? { ...st, ...patch } : st)) : row)));

  const validate = (): void => {
    if (!cur) return;
    const next = sets.map((row, i) => (i === cur.i ? row.map((st, s) => (s === cur.s ? { ...st, done: true } : st)) : row));
    setSets(next);
    vibrate(40);
    if (next[cur.i].every((st) => st.done) && profile.healthStatus === 'ramp_up') setPainFor(cur.i);
    const after = steps.slice(current + 1).find((st) => !disabled.includes(st.i) && !next[st.i][st.s].done);
    if (!after) {
      setRest(null);
      return;
    }
    const group = plan[cur.i].supersetGroup;
    const pairing = group !== undefined && plan[after.i].supersetGroup === group && after.i > cur.i;
    const sec = pairing ? 10 : plan[cur.i].restSec;
    setRest({ end: Date.now() + sec * 1000, total: sec, label: describe(after.i, after.s, next) });
  };

  const scaleLoad = (ex: Exercise | undefined, kg: number): number => {
    if (kg <= 0 || rampFactor >= 1) return kg;
    const step = ex ? loadStep(ex) : 2.5;
    return Math.max(step, roundLoad(kg * rampFactor, step));
  };

  const prefillAll = async (): Promise<void> => {
    const lasts = await Promise.all(ids.map((id) => getLastPerformance(id)));
    setSets((prev) =>
      prev.map((row, i) => {
        const last = lasts[i];
        if (last.length === 0) return row;
        return row.map((st, s) => {
          if (st.done) return st;
          const ref = s < last.length ? last[s] : last[last.length - 1];
          return { ...st, reps: ref.reps, load: scaleLoad(getExercise(ids[i]), ref.loadKg) };
        });
      }),
    );
  };

  const applySuggestion = (i: number, sg: Suggestion): void =>
    setSets((prev) => prev.map((row, k) => (k === i ? row.map((st) => (st.done ? st : { ...st, load: sg.loadKg, reps: sg.reps })) : row)));

  const swap = (i: number, newId: string): void => {
    const ex = getExercise(newId);
    if (!ex) return;
    const est = estimateStartLoad(ex, profile);
    const load = est > 0 ? Math.max(loadStep(ex), roundLoad(est * rampFactor, loadStep(ex))) : 0;
    setIds((prev) => prev.map((x, k) => (k === i ? newId : x)));
    setSets((prev) =>
      prev.map((row, k) =>
        k === i ? row.map((st) => (st.done ? st : { ...st, load, reps: ex.isometric ? ex.defaultReps[0] : st.reps })) : row,
      ),
    );
  };

  const submitPain = (level: number): void => {
    if (painFor === null) return;
    const exId = ids[painFor];
    const verdict = evaluatePain(level);
    setPains((p) => [...p, { level, exerciseId: exId }]);
    if (verdict.disable) {
      setDisabled((d) => [...d, painFor]);
      setAlertMsg(`${getExercise(exId)?.name ?? 'Exercice'} : ${verdict.message}`);
    } else {
      setAlertMsg('');
    }
    setPainFor(null);
  };

  const toggleVoice = (): void => {
    const v = !voice;
    setVoice(v);
    void patchProfile({ voiceEnabled: v });
    if (v) speak('Voix activée');
  };

  const finish = async (): Promise<void> => {
    setSaving(true);
    const date = todayISO();
    const endedAt = Date.now();
    const durationSec = Math.round((endedAt - startedAt.current) / 1000);
    const done: { exerciseId: string; setIndex: number; reps: number; loadKg: number; iso: boolean }[] = [];
    sets.forEach((row, i) =>
      row.forEach((st, s) => {
        if (st.done) done.push({ exerciseId: ids[i], setIndex: s, reps: st.reps, loadKg: st.load, iso: getExercise(ids[i])?.isometric === true });
      }),
    );
    const tonnage = Math.round(done.reduce((a, d) => a + d.reps * d.loadKg, 0));
    const prs: PrItem[] = [];

    await db.transaction('rw', [db.sessions, db.sets, db.records, db.painLogs], async () => {
      const sessionId = await db.sessions.add({
        dayKey: day.key, date, startedAt: startedAt.current, endedAt, durationSec,
        tonnageKg: tonnage, rampUp: rampFactor < 1, crowded,
      });
      if (done.length > 0) {
        await db.sets.bulkAdd(
          done.map((d) => ({
            sessionId, exerciseId: d.exerciseId, date, setIndex: d.setIndex, reps: d.reps, loadKg: d.loadKg, isWarmup: false,
            ...(d.iso ? { durationSec: d.reps } : {}),
          })),
        );
      }
      const byEx = new Map<string, { reps: number; loadKg: number }[]>();
      for (const d of done) byEx.set(d.exerciseId, [...(byEx.get(d.exerciseId) ?? []), { reps: d.reps, loadKg: d.loadKg }]);
      for (const [exerciseId, list] of byEx) {
        const candidates: [RecordKind, number][] = [
          ['maxLoad', Math.max(0, ...list.map((s) => s.loadKg))],
          ['maxReps', Math.max(0, ...list.filter((s) => s.loadKg === 0).map((s) => s.reps))],
          ['est1RM', Math.max(0, ...list.filter((s) => s.loadKg > 0).map((s) => est1RM(s.reps, s.loadKg)))],
          ['maxVolume', Math.round(list.reduce((a, s) => a + s.reps * (s.loadKg > 0 ? s.loadKg : 1), 0))],
        ];
        for (const [kind, value] of candidates) {
          if (value <= 0) continue;
          const prev = await db.records.where('[exerciseId+kind]').equals([exerciseId, kind]).toArray();
          const best = prev.reduce((m, r) => Math.max(m, r.value), 0);
          if (value > best) {
            await db.records.add({ exerciseId, kind, value, date, sessionId });
            if (prev.length > 0) prs.push({ name: getExercise(exerciseId)?.name ?? exerciseId, kind, value });
          }
        }
      }
      if (pains.length > 0) {
        await db.painLogs.bulkAdd(pains.map((p) => ({ date, level: p.level, exerciseId: p.exerciseId, sessionId })));
      }
    });

    await recordTraining(date, profile.daysPerWeek);
    clearDraft();
    setSummary({ tonnage, durationSec, sets: done.length, prs });
    setSaving(false);
  };

  const quit = (): void => {
    if (window.confirm('Quitter sans enregistrer cette séance ?')) {
      clearDraft();
      onExit();
    }

  if (summary) {
    return (
      <div className="space-y-4">
        <div className="card space-y-2">
          <h2 className="text-xl font-bold">Séance enregistrée</h2>
          <p>Durée : {Math.max(1, Math.round(summary.durationSec / 60))} min · {summary.sets} séries · Tonnage : {summary.tonnage} kg</p>
          {summary.prs.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5 text-pulse">
              {summary.prs.map((r, k) => <li key={k}>Record · {r.name} · {PR_LABEL[r.kind]} : {fmt(r.value)}</li>)}
            </ul>
          ) : (
            <p className="text-sm text-white/60">Aucun nouveau record cette fois.</p>
          )}
        </div>
        <button type="button" className="btn-primary w-full" onClick={onExit}>Retour</button>
      </div>
    );
  }

  const curEx = cur ? getExercise(ids[cur.i]) : undefined;
  const painEx = painFor !== null ? getExercise(ids[painFor]) : undefined;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold">{day.label}</h2>
          <p className="text-xs text-white/50">{wake ? 'Écran maintenu allumé' : 'Écran non verrouillé (non supporté)'}</p>
        </div>
        <button type="button" className="btn-ghost px-4" aria-label={voice ? 'Désactiver la voix' : 'Activer la voix'} onClick={toggleVoice}>
          {voice ? <Volume2 size={22} /> : <VolumeX size={22} />}
        </button>
      </div>

      {rest && (
        <RestTimer
          key={rest.end}
          rest={rest}
          voice={voice}
          onAdd={() => setRest((r) => (r ? { ...r, end: r.end + 15000, total: r.total + 15 } : r))}
          onDone={clearRest}
        />
      )}

      {alertMsg && <div className="rounded-2xl bg-injury/20 p-3 text-sm">{alertMsg}</div>}

      {painFor !== null && painEx && (
        <PainPanel name={painEx.name} onSubmit={submitPain} onCancel={() => setPainFor(null)} />
      )}

      {cur && curEx ? (
        <ExerciseCard
          key={`${cur.i}-${ids[cur.i]}`}
          ex={curEx}
          plan={plan[cur.i]}
          rows={sets[cur.i]}
          currentSet={cur.s}
          rampFactor={rampFactor}
          voice={voice}
          canSwap={!sets[cur.i].some((st) => st.done)}
          alternatives={getSubstitutes(ids[cur.i], { environment: profile.environment, zones: profile.zones, limit: 2 })}
          onEdit={(s, patch) => edit(cur.i, s, patch)}
          onValidate={validate}
          onPrefill={() => void prefillAll()}
          onSwap={(id) => swap(cur.i, id)}
          onPain={() => setPainFor(cur.i)}
          onApply={(sg) => applySuggestion(cur.i, sg)}
        />
      ) : (
        <div className="card">
          <p className="font-bold">Toutes les séries sont terminées.</p>
          <p className="text-sm text-white/60">Enregistre la séance pour mettre à jour tes records et ta série.</p>
        </div>
      )}

      <ul className="space-y-1 text-sm">
        {plan.map((p, i) => {
          const n = sets[i].filter((st) => st.done).length;
          const off = disabled.includes(i);
          return (
            <li key={i} className={`flex justify-between rounded-xl bg-ink-900 px-3 py-2 ${off ? 'text-white/40 line-through' : ''}`}>
              <span>{getExercise(ids[i])?.name ?? ids[i]}</span>
              <span className="text-white/60">{off ? 'désactivé' : `${n}/${p.sets}`}</span>
            </li>
          );
        })}
      </ul>

      <div className="grid grid-cols-1 gap-2">
        <button type="button" className="btn-primary" disabled={saving} onClick={() => void finish()}>
          {saving ? 'Enregistrement…' : 'Terminer et enregistrer'}
        </button>
        <button type="button" className="btn-ghost" onClick={quit}>Quitter sans enregistrer</button>
      </div>
    </div>
  );
}
