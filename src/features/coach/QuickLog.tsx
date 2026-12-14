import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Droplets, Footprints, Pill, RotateCcw } from 'lucide-react';
import { db, upsertDailyMetric } from '../../db/db';
import { computeNutrition } from '../../utils/physiology';
import { todayISO } from '../../utils/date';
import type { UserProfile } from '../../types';
import { Stepper } from '../workout/Stepper';

const STEPS_GOAL = 8000;

function Progress({ label, value, max, unit }: { label: string; value: number; max: number; unit: string }) {
  const pct = Math.min(100, Math.round((value / Math.max(1, max)) * 100));
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span className="text-white/60">{value} / {max} {unit}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-ink-700">
        <div className="h-full rounded-full bg-pulse" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function QuickLog({ profile }: { profile: UserProfile }) {
  const today = todayISO();
  const m = useLiveQuery(() => db.dailyMetrics.get(today), [today]);
  const [dayType, setDayType] = useState<'on' | 'off'>(profile.healthStatus === 'medical_leave' ? 'off' : 'on');
  const plan = useMemo(() => computeNutrition(profile), [profile]);
  const t = dayType === 'on' ? plan.on : plan.off;

  const protein = m?.proteinG ?? 0;
  const water = m?.waterMl ?? 0;
  const steps = m?.steps ?? 0;
  const creatine = m?.creatine ?? false;

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">Nutrition & quotidien</h2>
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-ink-800 p-1 text-xs font-semibold">
          {(['on', 'off'] as const).map((k) => (
            <button
              key={k} type="button" onClick={() => setDayType(k)}
              className={`rounded-xl px-3 py-2 ${dayType === k ? 'bg-pulse text-ink-950' : 'text-white/70'}`}
            >
              Jour {k === 'on' ? 'ON' : 'OFF'}
            </button>
          ))}
        </div>
      </div>

      <p className="text-sm text-white/70">
        Objectif : {t.kcal} kcal · P {t.proteinG} g · G {t.carbsG} g · L {t.fatG} g
      </p>

      <Progress label="Protéines" value={protein} max={t.proteinG} unit="g" />
      <Progress label="Hydratation" value={water} max={t.waterMl} unit="ml" />

      <div className="grid grid-cols-2 gap-2">
        <button type="button" className="btn-ghost" onClick={() => void upsertDailyMetric(today, { proteinG: protein + 25 })}>+25 g shaker</button>
        <button type="button" className="btn-ghost" onClick={() => void upsertDailyMetric(today, { proteinG: protein + 35 })}>+35 g repas</button>
        <button type="button" className="btn-ghost" onClick={() => void upsertDailyMetric(today, { waterMl: water + 500 })}><Droplets size={18} />+500 ml eau</button>
        <button
          type="button" className={creatine ? 'btn-primary' : 'btn-ghost'}
          onClick={() => void upsertDailyMetric(today, { creatine: !creatine })}
        >
          {creatine ? <Check size={18} /> : <Pill size={18} />}Créatine OK
        </button>
      </div>

      <button
        type="button" className="flex items-center gap-1.5 text-xs text-white/50 underline"
        onClick={() => { if (window.confirm('Remettre protéines et eau à zéro pour aujourd’hui ?')) void upsertDailyMetric(today, { proteinG: 0, waterMl: 0 }); }}
      >
        <RotateCcw size={12} />Corriger une erreur : remettre à zéro
      </button>

      <div className="space-y-2 border-t border-ink-700 pt-4">
        <p className="flex items-center gap-2 text-sm font-semibold"><Footprints size={16} className="text-pulse" />Pas du jour (NEAT)</p>
        <Progress label="Objectif quotidien" value={steps} max={STEPS_GOAL} unit="pas" />
        <div className="flex justify-center">
          <Stepper value={steps} step={1000} min={0} max={60000} unit="pas" onChange={(v) => void upsertDailyMetric(today, { steps: v })} />
        </div>
      </div>
    </div>
  );
}
