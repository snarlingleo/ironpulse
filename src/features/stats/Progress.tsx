import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getExercise } from '../../data/exercises';
import { db } from '../../db/db';
import { est1RM } from '../../utils/workoutMath';

export function Progress() {
  const sets = useLiveQuery(() => db.sets.toArray(), []);
  const [chosen, setChosen] = useState('');

  const ids = useMemo(() => Array.from(new Set((sets ?? []).filter((s) => !s.isWarmup).map((s) => s.exerciseId))), [sets]);
  const id = chosen && ids.includes(chosen) ? chosen : ids.at(0) ?? '';

  const series = useMemo(() => {
    const byDate = new Map<string, { load: number; rm: number }>();
    for (const s of sets ?? []) {
      if (s.isWarmup || s.exerciseId !== id) continue;
      const cur = byDate.get(s.date) ?? { load: 0, rm: 0 };
      byDate.set(s.date, {
        load: Math.max(cur.load, s.loadKg),
        rm: Math.max(cur.rm, s.loadKg > 0 ? est1RM(s.reps, s.loadKg) : s.reps),
      });
    }
    return Array.from(byDate)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([d, v]) => ({ label: d.slice(5).split('-').reverse().join('/'), charge: v.load, rm: v.rm }));
  }, [sets, id]);

  if (!sets) return <p className="text-white/60">Chargement…</p>;
  if (ids.length === 0) return <div className="card text-sm text-white/60">Termine une séance pour voir tes courbes de progression.</div>;

  const bodyweight = series.every((p) => p.charge === 0);

  return (
    <div className="card space-y-3">
      <select className="field" value={id} onChange={(e) => setChosen(e.target.value)}>
        {ids.map((x) => <option key={x} value={x}>{getExercise(x)?.name ?? x}</option>)}
      </select>
      {series.length < 2 ? (
        <p className="text-sm text-white/60">Il faut au moins 2 séances avec cet exercice pour tracer la courbe.</p>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
              <CartesianGrid stroke="#252a33" strokeDasharray="3 3" />
              <XAxis dataKey="label" stroke="#9ca3af" fontSize={11} />
              <YAxis stroke="#9ca3af" fontSize={11} />
              <Tooltip contentStyle={{ background: '#12151a', border: '1px solid #343b47', borderRadius: 12 }} />
              {!bodyweight && <Line type="monotone" dataKey="charge" name="Charge max (kg)" stroke="#6b7280" strokeWidth={1.5} dot={{ r: 2 }} />}
              <Line type="monotone" dataKey="rm" name={bodyweight ? 'Reps max' : '1RM estimé (kg)'} stroke="#c6f432" strokeWidth={3} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
