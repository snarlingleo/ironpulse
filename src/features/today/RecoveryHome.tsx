import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Droplets, Moon, Snowflake, Wind } from 'lucide-react';
import { db, upsertDailyMetric } from '../../db/db';
import { computeNutrition } from '../../utils/physiology';
import { generateCrossEducationSession, generateRecoverySession } from '../../utils/programGenerator';
import { todayISO } from '../../utils/date';
import type { UserProfile } from '../../types';
import { DayCard } from './DayCard';

function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = Math.min(100, Math.round((value / Math.max(1, max)) * 100));
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span className="text-white/60">{value} / {max}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-ink-700">
        <div className="h-full rounded-full bg-pulse" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Breathing() {
  return (
    <div className="flex flex-col items-center gap-2">
      <svg viewBox="0 0 120 120" className="h-32 w-32" role="img" aria-label="Cercle de respiration">
        <circle cx={60} cy={60} r={30} fill="none" stroke="#c6f432" strokeWidth={3} opacity={0.35} />
        <circle cx={60} cy={60} r={30} fill="#c6f432" fillOpacity={0.25} stroke="#c6f432" strokeWidth={2}>
          <animate attributeName="r" values="30;52;30" keyTimes="0;0.4;1" dur="10s" repeatCount="indefinite" calcMode="spline" keySplines=".4 0 .2 1;.4 0 .2 1" />
        </circle>
      </svg>
      <p className="text-sm text-white/70">Inspire 4 s par le nez · expire 6 s par la bouche</p>
    </div>
  );
}

type Mode = 'none' | 'lower' | 'cross';

export function RecoveryHome({ profile }: { profile: UserProfile }) {
  const today = todayISO();
  const metric = useLiveQuery(() => db.dailyMetrics.get(today), [today]);
  const streak = useLiveQuery(async () => (await db.streak.get(1)) ?? null, []);
  const plan = useMemo(() => computeNutrition(profile), [profile]);
  const lower = useMemo(() => generateRecoverySession(profile), [profile]);
  const cross = useMemo(() => generateCrossEducationSession(profile), [profile]);
  const [mode, setMode] = useState<Mode>('none');

  const protein = metric?.proteinG ?? 0;
  const water = metric?.waterMl ?? 0;
  const sleep = metric?.sleep;

  return (
    <div className="space-y-4">
      <div className="card space-y-2">
        <h2 className="flex items-center gap-2 text-xl font-bold"><Snowflake className="text-pulse" size={22} />Temps de récupération</h2>
        <p className="text-white/80">
          Ton corps répare. Aujourd’hui, l’objectif est simple : manger, boire, dormir, respirer.
        </p>
        <p className="text-sm text-pulse">
          Ta série est gelée{streak ? ` à ${streak.current} séance(s)` : ''} : aucune perte pendant l’arrêt.
        </p>
      </div>

      <div className="card space-y-4">
        <h3 className="font-bold">Cicatrisation</h3>
        <Bar value={protein} max={plan.on.proteinG} label="Protéines (g)" />
        <Bar value={water} max={plan.on.waterMl} label="Hydratation (ml)" />
        <div className="grid grid-cols-3 gap-2">
          <button className="btn-ghost px-2 text-sm" onClick={() => void upsertDailyMetric(today, { proteinG: protein + 25 })}>+25 g shaker</button>
          <button className="btn-ghost px-2 text-sm" onClick={() => void upsertDailyMetric(today, { proteinG: protein + 35 })}>+35 g repas</button>
          <button className="btn-ghost px-2 text-sm" onClick={() => void upsertDailyMetric(today, { waterMl: water + 500 })}><Droplets size={16} />+500 ml</button>
        </div>
        <div>
          <p className="mb-2 flex items-center gap-2 text-sm"><Moon size={16} />Sommeil cette nuit (1 = mauvais, 5 = excellent)</p>
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                className={sleep === n ? 'btn-primary px-0' : 'btn-ghost px-0'}
                onClick={() => void upsertDailyMetric(today, { sleep: n })}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
        {plan.notes.map((n) => <p key={n} className="text-xs text-white/60">{n}</p>)}
      </div>

      <div className="card space-y-2">
        <h3 className="flex items-center gap-2 font-bold"><Wind size={18} className="text-pulse" />Respiration douce</h3>
        <Breathing />
      </div>

      <div className="card space-y-3">
        <h3 className="font-bold">Mouvement optionnel</h3>
        <p className="text-sm text-white/70">À faire uniquement si tu te sens bien et sans aucune douleur. Arrête-toi au moindre signal.</p>
        <button className="btn-ghost w-full" onClick={() => setMode(mode === 'lower' ? 'none' : 'lower')}>
          Bas du corps, sans pression thoracique
        </button>
        {cross ? (
          <button className="btn-ghost w-full" onClick={() => setMode(mode === 'cross' ? 'none' : 'cross')}>
            Cross-Education : travail doux du côté sain
          </button>
        ) : (
          <p className="text-xs text-white/50">Cross-Education indisponible : marque une blessure latéralisée du haut du corps sur la Body Map.</p>
        )}
        {mode === 'lower' && <DayCard day={lower} />}
        {mode === 'cross' && cross && <DayCard day={cross} />}
      </div>
    </div>
  );
}
