import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, getActiveProgram } from '../../db/db';
import { rampUpState } from '../../utils/physiology';
import {
  generateCrossEducationSession, generateRecoverySession, regenerateDay, type CrowdedKit,
} from '../../utils/programGenerator';
import { todayISO } from '../../utils/date';
import type { ProgramDay, UserProfile } from '../../types';
import { ExerciseLab } from '../dev/ExerciseLab';
import { DayCard } from '../today/DayCard';
import { Chronos } from './Chronos';
import { clearDraft, loadDraft, type LiveDraft } from '../../utils/draft';
import { LiveSession } from './LiveSession';

type Sub = 'session' | 'chrono' | 'library';
interface Option { id: string; label: string; day: ProgramDay; special: boolean }
interface Started { day: ProgramDay; crowded: boolean; rampFactor: number; resume?: LiveDraft }

const SUBS: { key: Sub; label: string }[] = [
  { key: 'session', label: 'Séance' },
  { key: 'chrono', label: 'Chronos' },
  { key: 'library', label: 'Exercices' },
];

export function WorkoutTab({ profile }: { profile: UserProfile }) {
  const data = useLiveQuery(async () => ({
    program: (await getActiveProgram()) ?? null,
    sessions: await db.sessions.count(),
  }), []);
  const [sub, setSub] = useState<Sub>('session');
  const [choice, setChoice] = useState('');
  const [kit, setKit] = useState<CrowdedKit | null>(profile.crowdedMode ? 'dumbbell' : null);
  const [started, setStarted] = useState<Started | null>(null);
  const [draft, setDraft] = useState<LiveDraft | null>(() => loadDraft());

  const options = useMemo<Option[]>(() => {
    if (profile.healthStatus === 'medical_leave') {
      const list: Option[] = [{ id: 'recovery', label: 'Reprise douce · bas du corps', day: generateRecoverySession(profile), special: true }];
      const cross = generateCrossEducationSession(profile);
      if (cross) list.push({ id: 'cross', label: cross.label, day: cross, special: true });
      return list;
    }
    return (data?.program?.days ?? []).map((d) => ({ id: d.key, label: d.label, day: d, special: false }));
  }, [profile, data?.program]);

  if (started) {
    return (
      <LiveSession
        profile={profile} day={started.day} crowded={started.crowded} rampFactor={started.rampFactor}
        resume={started.resume}
        onExit={() => { setStarted(null); setDraft(loadDraft()); }}
      />
    );
  }

  const ramp = profile.healthStatus === 'ramp_up' ? rampUpState(profile.rampUpStart, todayISO()) : null;
  const rampFactor = ramp && ramp.active ? ramp.factor : 1;
  const sessions = data?.sessions ?? 0;
  const defaultId = options.length > 0 ? options[sessions % options.length].id : '';
  const selected = options.find((o) => o.id === (choice || defaultId)) ?? options.at(0);
  const shownDay =
    selected && kit && !selected.special ? regenerateDay(profile, selected.day.key, kit) ?? selected.day : selected?.day;
  const crowded = selected !== undefined && !selected.special && kit !== null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {SUBS.map((s) => (
          <button key={s.key} type="button" className={sub === s.key ? 'btn-primary' : 'btn-ghost'} onClick={() => setSub(s.key)}>
            {s.label}
          </button>
        ))}
      </div>

      {sub === 'chrono' && <Chronos voice={profile.voiceEnabled} />}
      {sub === 'library' && <ExerciseLab />}

      {sub === 'session' && (
        <>
          {profile.healthStatus === 'medical_leave' && (
            <p className="rounded-2xl bg-pulse-soft p-3 text-sm">Arrêt médical : seules les séances douces sont proposées. Ta série reste gelée.</p>
          )}
          {ramp && ramp.active && (
            <p className="rounded-2xl bg-pulse-soft p-3 text-sm">
              Reprise progressive : semaine {ramp.week} / 2, charges à {Math.round(ramp.factor * 100)} %. Une douleur supérieure à 3/10 désactive l’exercice.
            </p>
          )}
          {options.length === 0 ? (
            <p className="text-white/60">Programme en cours de génération…</p>
          ) : (
            <>
              <select className="field" value={selected?.id ?? ''} onChange={(e) => setChoice(e.target.value)}>
                {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
              </select>
              {selected && !selected.special && (
                <div className="grid grid-cols-1 gap-2">
                  <button type="button" className={kit === 'dumbbell' ? 'btn-primary' : 'btn-ghost'} onClick={() => setKit(kit === 'dumbbell' ? null : 'dumbbell')}>
                    Salle bondée : une paire d’haltères
                  </button>
                  <button type="button" className={kit === 'cable' ? 'btn-primary' : 'btn-ghost'} onClick={() => setKit(kit === 'cable' ? null : 'cable')}>
                    Coin unique : une poulie
                  </button>
                </div>
              )}
              {shownDay && (
                <div className="card space-y-3">
                  <DayCard day={shownDay} />
                  <button
                    type="button"
                    className="btn-primary w-full"
                    onClick={() => setStarted({ day: shownDay, crowded, rampFactor })}
                  >
                    Démarrer la séance
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
