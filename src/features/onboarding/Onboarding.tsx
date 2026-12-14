import { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { saveProfile } from '../../db/db';
import { saveProgram } from '../../db/programRepo';
import { computeNutrition } from '../../utils/physiology';
import { generateProgram } from '../../utils/programGenerator';
import { syncStreakWithHealth } from '../../utils/streak';
import { todayISO } from '../../utils/date';
import type {
  DaysPerWeek, Environment, Goal, HealthStatus, Level, MorphologyTrait, SessionDuration, Sex,
  UserProfile, ZoneMark,
} from '../../types';
import { BodyMap } from './BodyMap';

interface Opt<T> { v: T; label: string; hint?: string }

const SEX: Opt<Sex>[] = [{ v: 'male', label: 'Homme' }, { v: 'female', label: 'Femme' }];
const GOALS: Opt<Goal>[] = [
  { v: 'muscle', label: 'Prise de muscle' },
  { v: 'strength', label: 'Force' },
  { v: 'fat_loss', label: 'Perte de gras' },
  { v: 'fitness', label: 'Remise en forme' },
];
const LEVELS: Opt<Level>[] = [
  { v: 'beginner', label: 'Débutant', hint: '< 6 mois' },
  { v: 'intermediate', label: 'Intermédiaire', hint: '6 mois à 3 ans' },
  { v: 'advanced', label: 'Avancé / Pro', hint: '> 3 ans' },
];
const ENVS: Opt<Environment>[] = [
  { v: 'gym', label: 'Salle complète' },
  { v: 'home', label: 'Maison', hint: 'Haltères, élastiques' },
  { v: 'outdoor', label: 'Extérieur', hint: 'Street workout' },
];
const DAYS: Opt<DaysPerWeek>[] = [2, 3, 4, 5, 6].map((n) => ({ v: n as DaysPerWeek, label: String(n) }));
const DURATIONS: Opt<SessionDuration>[] = [30, 45, 60, 90].map((n) => ({ v: n as SessionDuration, label: `${n} min` }));
const STATUSES: Opt<HealthStatus>[] = [
  { v: 'active', label: 'Actif', hint: 'Aucun arrêt' },
  { v: 'medical_leave', label: 'En arrêt / convalescence', hint: 'Série gelée' },
  { v: 'ramp_up', label: 'Reprise progressive', hint: '55 % puis 75 %' },
];
const MORPHS: Opt<MorphologyTrait>[] = [
  { v: 'long_arms', label: 'Bras longs' },
  { v: 'long_femurs', label: 'Fémurs longs' },
  { v: 'stiff_ankles', label: 'Chevilles raides' },
];

interface Draft {
  sex: Sex;
  age: string;
  height: string;
  weight: string;
  morphology: MorphologyTrait[];
  goal: Goal;
  level: Level;
  environment: Environment;
  daysPerWeek: DaysPerWeek;
  durationMin: SessionDuration;
  crowdedMode: boolean;
  zones: ZoneMark[];
  healthStatus: HealthStatus;
}

const INITIAL: Draft = {
  sex: 'male', age: '30', height: '175', weight: '75', morphology: [],
  goal: 'muscle', level: 'beginner', environment: 'gym', daysPerWeek: 3, durationMin: 60,
  crowdedMode: false, zones: [], healthStatus: 'active',
};

const num = (s: string): number => Number(s.replace(',', '.'));
const inRange = (s: string, lo: number, hi: number): boolean => {
  const n = num(s);
  return Number.isFinite(n) && n >= lo && n <= hi;
};
const bioValid = (d: Draft): boolean => inRange(d.age, 14, 90) && inRange(d.height, 120, 230) && inRange(d.weight, 30, 250);

function buildProfile(d: Draft): Omit<UserProfile, 'id' | 'updatedAt'> {
  const now = Date.now();
  const today = todayISO();
  return {
    onboardingDone: true,
    sex: d.sex,
    age: Math.round(num(d.age)),
    heightCm: Math.round(num(d.height)),
    weightKg: Math.round(num(d.weight) * 10) / 10,
    morphology: d.morphology,
    goal: d.goal,
    level: d.level,
    environment: d.environment,
    daysPerWeek: d.daysPerWeek,
    durationMin: d.durationMin,
    crowdedMode: d.crowdedMode,
    zones: d.zones,
    healthStatus: d.healthStatus,
    ...(d.healthStatus === 'ramp_up' ? { rampUpStart: today } : {}),
    ...(d.healthStatus === 'medical_leave' ? { medicalLeaveStart: today } : {}),
    voiceEnabled: true,
    createdAt: now,
  };
}

function Options<T extends string | number>({ value, options, onChange, cols = 2 }: {
  value: T; options: readonly Opt<T>[]; onChange: (v: T) => void; cols?: number;
}) {
  return (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          onClick={() => onChange(o.v)}
          className={`min-h-tap rounded-2xl border px-3 py-2 text-left transition active:scale-[0.97] ${
            value === o.v ? 'border-pulse bg-pulse-soft' : 'border-ink-600 bg-ink-800 text-white/80'
          }`}
        >
          <span className="block font-semibold">{o.label}</span>
          {o.hint && <span className="block text-xs text-white/60">{o.hint}</span>}
        </button>
      ))}
    </div>
  );
}

function Label({ children }: { children: string }) {
  return <p className="mb-2 mt-5 text-sm font-semibold text-white/70">{children}</p>;
}

const STEP_TITLES = ['Biométrie', 'Objectif & niveau', 'Logistique', 'Santé & Body Map'] as const;

export function Onboarding() {
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>(INITIAL);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const set = <K extends keyof Draft>(key: K, value: Draft[K]): void => setD((prev) => ({ ...prev, [key]: value }));

  const toggleMorph = (m: MorphologyTrait): void =>
    set('morphology', d.morphology.includes(m) ? d.morphology.filter((x) => x !== m) : [...d.morphology, m]);

  const preview = useMemo(() => {
    if (!bioValid(d)) return null;
    const p = buildProfile(d);
    return computeNutrition({
      sex: p.sex, age: p.age, heightCm: p.heightCm, weightKg: p.weightKg, goal: p.goal,
      level: p.level, durationMin: p.durationMin, healthStatus: p.healthStatus, zones: p.zones,
    });
  }, [d]);

  const canNext = step !== 0 || bioValid(d);

  const finish = async (): Promise<void> => {
    setBusy(true);
    setError('');
    try {
      const base = buildProfile(d);
      await saveProfile(base);
      const full: UserProfile = { ...base, id: 1, updatedAt: Date.now() };
      await saveProgram(generateProgram(full));
      await syncStreakWithHealth(full.healthStatus);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur inattendue lors de l’enregistrement.');
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex h-full max-w-xl flex-col bg-ink-950">
      <header className="px-4 pb-3" style={{ paddingTop: 'calc(var(--safe-top) + 1rem)' }}>
        <h1 className="text-2xl font-extrabold">
          Iron<span className="text-pulse">Pulse</span>
        </h1>
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {STEP_TITLES.map((t, i) => (
            <div key={t} className={`h-1.5 rounded-full ${i <= step ? 'bg-pulse' : 'bg-ink-700'}`} />
          ))}
        </div>
        <p className="mt-2 text-sm text-white/60">Étape {step + 1} / 4 · {STEP_TITLES[step]}</p>
      </header>

      <main className="flex-1 overflow-y-auto px-4 pb-6">
        {step === 0 && (
          <div>
            <Label>Sexe</Label>
            <Options value={d.sex} options={SEX} onChange={(v) => set('sex', v)} />
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label>Âge</Label>
                <input className="field" inputMode="numeric" value={d.age} onChange={(e) => set('age', e.target.value)} />
              </div>
              <div>
                <Label>Taille (cm)</Label>
                <input className="field" inputMode="numeric" value={d.height} onChange={(e) => set('height', e.target.value)} />
              </div>
              <div>
                <Label>Poids (kg)</Label>
                <input className="field" inputMode="decimal" value={d.weight} onChange={(e) => set('weight', e.target.value)} />
              </div>
            </div>
            {!bioValid(d) && (
              <p className="mt-2 text-sm text-gene">Âge 14–90, taille 120–230 cm, poids 30–250 kg.</p>
            )}
            <Label>Morphologie (plusieurs choix possibles, aucun = standard)</Label>
            <div className="grid grid-cols-1 gap-2">
              {MORPHS.map((m) => (
                <button
                  key={m.v}
                  type="button"
                  onClick={() => toggleMorph(m.v)}
                  className={`flex min-h-tap items-center justify-between rounded-2xl border px-4 font-semibold ${
                    d.morphology.includes(m.v) ? 'border-pulse bg-pulse-soft' : 'border-ink-600 bg-ink-800 text-white/80'
                  }`}
                >
                  {m.label}
                  {d.morphology.includes(m.v) && <Check size={18} className="text-pulse" />}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div>
            <Label>Objectif</Label>
            <Options value={d.goal} options={GOALS} onChange={(v) => set('goal', v)} />
            <Label>Niveau</Label>
            <Options value={d.level} options={LEVELS} onChange={(v) => set('level', v)} cols={1} />
          </div>
        )}

        {step === 2 && (
          <div>
            <Label>Lieu d’entraînement</Label>
            <Options value={d.environment} options={ENVS} onChange={(v) => set('environment', v)} cols={1} />
            <Label>Jours par semaine</Label>
            <Options value={d.daysPerWeek} options={DAYS} onChange={(v) => set('daysPerWeek', v)} cols={5} />
            <Label>Durée cible par séance</Label>
            <Options value={d.durationMin} options={DURATIONS} onChange={(v) => set('durationMin', v)} cols={4} />
            {d.durationMin <= 45 && (
              <p className="mt-2 text-xs text-white/60">Les supersets antagonistes seront activés automatiquement.</p>
            )}
            <button
              type="button"
              onClick={() => set('crowdedMode', !d.crowdedMode)}
              className={`mt-5 flex min-h-tap w-full items-center justify-between rounded-2xl border px-4 text-left font-semibold ${
                d.crowdedMode ? 'border-pulse bg-pulse-soft' : 'border-ink-600 bg-ink-800 text-white/80'
              }`}
            >
              Salle bondée / coin unique par défaut
              {d.crowdedMode && <Check size={18} className="text-pulse" />}
            </button>
          </div>
        )}

        {step === 3 && (
          <div>
            <Label>Statut global</Label>
            <Options value={d.healthStatus} options={STATUSES} onChange={(v) => set('healthStatus', v)} cols={1} />
            <Label>Zones : rouge = blessure, orange = gêne, vert = priorité</Label>
            <BodyMap zones={d.zones} onChange={(z) => set('zones', z)} />
            {preview && (
              <div className="card mt-5 space-y-1 text-sm">
                <p className="font-bold">Tes besoins estimés</p>
                <p>Métabolisme de base : {preview.bmr} kcal</p>
                <p>Jour ON : {preview.on.kcal} kcal · {preview.on.proteinG} g de protéines · {(preview.on.waterMl / 1000).toFixed(1)} L d’eau</p>
                <p>Jour OFF : {preview.off.kcal} kcal · {preview.off.proteinG} g de protéines</p>
                {preview.notes.map((n) => <p key={n} className="text-pulse">{n}</p>)}
              </div>
            )}
            {error && <p className="mt-3 rounded-xl bg-injury/20 p-3 text-sm">{error}</p>}
          </div>
        )}
      </main>

      <footer
        className="grid grid-cols-[auto_1fr] gap-3 border-t border-ink-700 bg-ink-900 px-4 pt-3"
        style={{ paddingBottom: 'calc(var(--safe-bottom) + 0.75rem)' }}
      >
        <button type="button" className="btn-ghost" disabled={step === 0 || busy} onClick={() => setStep(step - 1)}>
          <ChevronLeft size={20} />
        </button>
        {step < 3 ? (
          <button type="button" className="btn-primary" disabled={!canNext} onClick={() => setStep(step + 1)}>
            Continuer <ChevronRight size={20} />
          </button>
        ) : (
          <button type="button" className="btn-primary" disabled={busy} onClick={() => void finish()}>
            {busy ? 'Génération…' : 'Générer mon programme'}
          </button>
        )}
      </footer>
    </div>
  );
}
