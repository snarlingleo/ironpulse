import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, TrendingDown, TrendingUp } from 'lucide-react';
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { db, upsertDailyMetric } from '../../db/db';
import { rollingAverage, weeklyTrend } from '../../utils/coachMath';
import { fmt } from '../../utils/feedback';
import { todayISO } from '../../utils/date';
import type { DailyMetric, UserProfile } from '../../types';

function Scale({ value, onChange }: { value: number | null; onChange: (n: number) => void }) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" className={value === n ? 'btn-primary px-0' : 'btn-ghost px-0'} onClick={() => onChange(n)}>
          {n}
        </button>
      ))}
    </div>
  );
}

const shortDate = (iso: string): string => iso.slice(5).split('-').reverse().join('/');

export function CheckIn({ profile }: { profile: UserProfile }) {
  const today = todayISO();
  const rows = useLiveQuery(() => db.dailyMetrics.orderBy('date').reverse().limit(90).toArray(), []);
  const metrics = useMemo<DailyMetric[]>(() => (rows ? [...rows].reverse() : []), [rows]);

  const [weight, setWeight] = useState('');
  const [sleep, setSleep] = useState<number | null>(null);
  const [energy, setEnergy] = useState<number | null>(null);
  const [soreness, setSoreness] = useState(0);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const hydrated = useRef(false);

  useEffect(() => {
    if (!rows || hydrated.current) return;
    hydrated.current = true;
    const t = rows.find((m) => m.date === today);
    if (!t) return;
    if (t.weightKg !== undefined) setWeight(String(t.weightKg).replace('.', ','));
    if (t.sleep !== undefined) setSleep(t.sleep);
    if (t.energy !== undefined) setEnergy(t.energy);
    if (t.soreness !== undefined) setSoreness(t.soreness);
  }, [rows, today]);

  const points = useMemo(
    () => metrics.filter((m) => m.weightKg !== undefined).map((m) => ({ date: m.date, value: m.weightKg ?? 0 })),
    [metrics],
  );
  const avgs = useMemo(() => rollingAverage(points), [points]);
  const trend = weeklyTrend(avgs);
  const chart = avgs.slice(-30).map((p) => ({ label: shortDate(p.date), poids: p.value, moyenne: p.avg }));
  const lastWeight = points.at(-1)?.value ?? profile.weightKg;

  const save = async (): Promise<void> => {
    setError('');
    const w = Number(weight.replace(',', '.'));
    if (weight.trim() !== '' && !(Number.isFinite(w) && w >= 30 && w <= 250)) {
      setError('Poids entre 30 et 250 kg.');
      return;
    }
    await upsertDailyMetric(today, {
      soreness,
      ...(weight.trim() !== '' ? { weightKg: Math.round(w * 10) / 10 } : {}),
      ...(sleep !== null ? { sleep } : {}),
      ...(energy !== null ? { energy } : {}),
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  };

  const advice: string[] = [];
  if (soreness >= 7) advice.push('Courbatures ou douleur élevées : allège la séance ou travaille un autre groupe musculaire.');
  if (sleep !== null && sleep <= 2) advice.push('Sommeil insuffisant : réduis le volume d’une série par exercice aujourd’hui.');
  if (energy !== null && energy <= 2) advice.push('Énergie basse : une séance courte ou de la mobilité suffit.');

  return (
    <div className="space-y-4">
      <div className="card space-y-4">
        <h2 className="font-bold">Check-in du jour (10 s)</h2>
        <div>
          <label className="mb-1 block text-sm text-white/70" htmlFor="weight">Poids du matin (kg)</label>
          <input
            id="weight" className="field" inputMode="decimal" value={weight}
            placeholder={`Dernier : ${fmt(lastWeight)}`} onChange={(e) => setWeight(e.target.value)}
          />
        </div>
        <div>
          <p className="mb-1 text-sm text-white/70">Sommeil (1 = mauvais, 5 = excellent)</p>
          <Scale value={sleep} onChange={setSleep} />
        </div>
        <div>
          <p className="mb-1 text-sm text-white/70">Énergie (1 = vide, 5 = en forme)</p>
          <Scale value={energy} onChange={setEnergy} />
        </div>
        <div>
          <p className="mb-1 text-sm text-white/70">Courbatures / douleur : {soreness}/10</p>
          <input
            type="range" min={0} max={10} step={1} value={soreness}
            onChange={(e) => setSoreness(Number(e.target.value))}
            className="h-10 w-full accent-[#c6f432]" aria-label="Courbatures ou douleur de 0 à 10"
          />
        </div>
        {error && <p className="text-sm text-injury">{error}</p>}
        {advice.map((a) => <p key={a} className="rounded-xl bg-ink-800 p-3 text-sm text-gene">{a}</p>)}
        <button type="button" className="btn-primary w-full" onClick={() => void save()}>
          {saved ? <><Check size={20} />Enregistré</> : 'Enregistrer'}
        </button>
      </div>

      <div className="card space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold">Poids · moyenne sur 7 jours</h3>
          {trend !== null && (
            <span className="chip gap-1">
              {trend <= 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}
              {trend > 0 ? '+' : ''}{fmt(trend)} kg / sem
            </span>
          )}
        </div>
        {chart.length < 2 ? (
          <p className="text-sm text-white/60">Pèse-toi au moins 2 jours pour voir la courbe. Garde la même heure et les mêmes conditions.</p>
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chart} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                <CartesianGrid stroke="#252a33" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="#9ca3af" fontSize={11} />
                <YAxis stroke="#9ca3af" fontSize={11} domain={[(min: number) => Math.floor(min - 1), (max: number) => Math.ceil(max + 1)]} />
                <Tooltip contentStyle={{ background: '#12151a', border: '1px solid #343b47', borderRadius: 12 }} />
                <Line type="monotone" dataKey="poids" name="Poids" stroke="#6b7280" strokeWidth={1.5} dot={{ r: 2 }} />
                <Line type="monotone" dataKey="moyenne" name="Moyenne 7 j" stroke="#c6f432" strokeWidth={3} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
        <p className="text-xs text-white/50">Une variation d’un jour à l’autre est normale : suis la courbe verte.</p>
      </div>
    </div>
  );
}
