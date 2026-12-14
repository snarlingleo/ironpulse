import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Flame, HeartPulse, Users } from 'lucide-react';
import { db, getActiveProgram, patchProfile } from '../../db/db';
import { saveProgram } from '../../db/programRepo';
import { computeNutrition, rampUpState } from '../../utils/physiology';
import { generateProgram, regenerateDay, type CrowdedKit } from '../../utils/programGenerator';
import { effectiveStreak, syncStreakWithHealth } from '../../utils/streak';
import { todayISO } from '../../utils/date';
import type { HealthStatus, UserProfile, ZoneMark } from '../../types';
import { BodyMap } from '../onboarding/BodyMap';
import { DayCard } from './DayCard';
import { RecoveryHome } from './RecoveryHome';

const STATUS_LABEL: Record<HealthStatus, string> = {
  active: 'Actif',
  medical_leave: 'En arrêt / convalescence',
  ramp_up: 'Reprise progressive',
};

function expectedRamp(profile: UserProfile): number {
  if (profile.healthStatus !== 'ramp_up') return 1;
  const st = rampUpState(profile.rampUpStart, todayISO());
  return st.active ? st.factor : 1;
}

function HealthCard({ profile }: { profile: UserProfile }) {
  const [editing, setEditing] = useState(false);
  const [zones, setZones] = useState<ZoneMark[]>(profile.zones);
  const ramp = rampUpState(profile.rampUpStart, todayISO());

  const changeStatus = async (s: HealthStatus): Promise<void> => {
    await patchProfile({
      healthStatus: s,
      ...(s === 'ramp_up' ? { rampUpStart: todayISO() } : {}),
      ...(s === 'medical_leave' ? { medicalLeaveStart: todayISO() } : {}),
    });
    await syncStreakWithHealth(s);
  };

  const saveZones = async (): Promise<void> => {
    await patchProfile({ zones });
    await saveProgram(generateProgram({ ...profile, zones }));
    setEditing(false);
  };

  return (
    <div className="card space-y-3">
      <h3 className="flex items-center gap-2 font-bold"><HeartPulse size={18} className="text-pulse" />Santé</h3>
      <div className="grid grid-cols-1 gap-2">
        {(Object.keys(STATUS_LABEL) as HealthStatus[]).map((s) => (
          <button
            key={s}
            className={profile.healthStatus === s ? 'btn-primary' : 'btn-ghost'}
            onClick={() => void changeStatus(s)}
          >
            {STATUS_LABEL[s]}
          </button>
        ))}
      </div>

      {profile.healthStatus === 'ramp_up' && (
        <div className="rounded-xl bg-pulse-soft p-3 text-sm">
          {ramp.completed ? (
            <>
              <p>Les 2 semaines de reprise sont terminées. Charges à 100 %.</p>
              <button className="btn-primary mt-2 w-full" onClick={() => void changeStatus('active')}>Terminer la reprise</button>
            </>
          ) : (
            <p>Reprise : semaine {ramp.week} / 2 · charges à {Math.round(ramp.factor * 100)} %. Après chaque exercice, une douleur supérieure à 3/10 désactive l’exercice.</p>
          )}
        </div>
      )}

      <button className="btn-ghost w-full" onClick={() => { setZones(profile.zones); setEditing(!editing); }}>
        {editing ? 'Fermer la Body Map' : 'Modifier la Body Map'}
      </button>
      {editing && (
        <div className="space-y-3">
          <BodyMap zones={zones} onChange={setZones} />
          <button className="btn-primary w-full" onClick={() => void saveZones()}>Enregistrer et régénérer</button>
        </div>
      )}
    </div>
  );
}

export function TodayTab({ profile }: { profile: UserProfile }) {
  const data = useLiveQuery(async () => ({
    program: (await getActiveProgram()) ?? null,
    sessions: await db.sessions.count(),
    streak: (await db.streak.get(1)) ?? null,
  }), []);
  const [kit, setKit] = useState<CrowdedKit | null>(null);
  const busy = useRef(false);
  const plan = useMemo(() => computeNutrition(profile), [profile]);

  useEffect(() => {
    if (!data || busy.current) return;
    if (data.program && data.program.rampFactor === expectedRamp(profile)) return;
    busy.current = true;
    void saveProgram(generateProgram(profile)).finally(() => { busy.current = false; });
  }, [data, profile]);

  if (!data) return <p className="text-white/60">Chargement…</p>;

  const streakValue = data.streak ? effectiveStreak(data.streak, profile.daysPerWeek) : 0;
  const header = (
    <div className="grid grid-cols-2 gap-3">
      <div className="card">
        <p className="flex items-center gap-1.5 text-xs text-white/60"><Flame size={14} />Série</p>
        <p className="text-2xl font-extrabold">{streakValue}{data.streak?.frozen ? ' ❄' : ''}</p>
      </div>
      <div className="card">
        <p className="text-xs text-white/60">Statut</p>
        <p className="font-bold">{STATUS_LABEL[profile.healthStatus]}</p>
      </div>
    </div>
  );

  if (profile.healthStatus === 'medical_leave') {
    return (
      <div className="space-y-4">
        {header}
        <RecoveryHome profile={profile} />
        <HealthCard profile={profile} />
      </div>
    );
  }

  const program = data.program;
  const day = program ? program.days[data.sessions % program.days.length] : undefined;
  const crowded = day && kit ? regenerateDay(profile, day.key, kit) : undefined;
  const shown = crowded ?? day;

  return (
    <div className="space-y-4">
      {header}

      <div className="card space-y-3">
        <p className="text-xs uppercase tracking-wide text-white/50">Séance du jour · {program?.name ?? '…'}</p>
        {shown ? <DayCard day={shown} /> : <p className="text-white/60">Génération du programme…</p>}
        <div className="grid grid-cols-1 gap-2">
          <button className="btn-ghost" onClick={() => setKit('dumbbell')}><Users size={18} />Salle bondée : une paire d’haltères</button>
          <button className="btn-ghost" onClick={() => setKit('cable')}><Users size={18} />Coin unique : une poulie</button>
          {kit && <button className="btn-primary" onClick={() => setKit(null)}>Revenir à la séance prévue</button>}
        </div>
        <p className="text-xs text-white/50">Le lancement de la séance en direct arrive au Lot 5.</p>
      </div>

      <div className="card space-y-2 text-sm">
        <h3 className="font-bold">Nutrition du jour</h3>
        <p>Jour ON : {plan.on.kcal} kcal · P {plan.on.proteinG} g · G {plan.on.carbsG} g · L {plan.on.fatG} g · {(plan.on.waterMl / 1000).toFixed(1)} L</p>
        <p>Jour OFF : {plan.off.kcal} kcal · P {plan.off.proteinG} g · G {plan.off.carbsG} g · L {plan.off.fatG} g · {(plan.off.waterMl / 1000).toFixed(1)} L</p>
        {plan.notes.map((n) => <p key={n} className="text-pulse">{n}</p>)}
      </div>

      <HealthCard profile={profile} />
    </div>
  );
}
