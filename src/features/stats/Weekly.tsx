import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Image as ImageIcon, Trophy } from 'lucide-react';
import { MUSCLE_GROUPS, MUSCLE_LABEL, getExercise } from '../../data/exercises';
import { db } from '../../db/db';
import { addDaysISO, mondayOf } from '../../utils/coachMath';
import { fmt } from '../../utils/feedback';
import { renderSessionCard, shareOrDownload } from '../../utils/sessionCard';
import { LANDMARKS, ZONE_LABEL, pushPullBalance, weeklyVolume, zoneOf, type Zone } from '../../utils/statsMath';
import { todayISO } from '../../utils/date';
import type { RecordKind } from '../../types';

const KIND: Record<RecordKind, string> = {
  maxLoad: 'Charge max', maxReps: 'Reps max', est1RM: '1RM estimé', maxVolume: 'Volume',
};
const ZONE_COLOR: Record<Zone, string> = {
  low: '#6b7280', effective: '#f59e0b', optimal: '#22c55e', high: '#ef4444',
};

export function Weekly() {
  const [offset, setOffset] = useState(0);
  const start = addDaysISO(mondayOf(todayISO()), offset * 7);
  const end = addDaysISO(start, 6);

  const data = useLiveQuery(async () => {
    const sessions = await db.sessions.where('date').between(start, end, true, true).toArray();
    const ids = new Set(sessions.map((s) => s.id));
    const sets = (await db.sets.where('date').between(start, end, true, true).toArray()).filter((s) => ids.has(s.sessionId));
    const records = await db.records.where('date').between(start, end, true, true).toArray();
    return { sessions, sets, records };
  }, [start, end]);

  const volume = useMemo(() => weeklyVolume(data?.sets ?? []), [data]);
  const balance = useMemo(() => pushPullBalance(data?.sets ?? []), [data]);

  if (!data) return <p className="text-white/60">Chargement…</p>;

  const tonnage = data.sessions.reduce((a, s) => a + s.tonnageKg, 0);
  const minutes = Math.round(data.sessions.reduce((a, s) => a + s.durationSec, 0) / 60);
  const maxScale = Math.max(...MUSCLE_GROUPS.map((g) => Math.max(volume[g], LANDMARKS[g].mrv)));

  const makeCard = async (id: number): Promise<void> => {
    const s = data.sessions.find((x) => x.id === id);
    if (!s) return;
    const sets = await db.sets.where('sessionId').equals(id).toArray();
    const blob = await renderSessionCard({ session: s, label: s.dayKey.replace(/_/g, ' '), sets });
    await shareOrDownload(blob, `ironpulse-${s.date}.png`);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-2">
        <button type="button" className="btn-ghost" onClick={() => setOffset(offset - 1)}>←</button>
        <p className="text-center text-sm font-semibold">
          {start.slice(8)}/{start.slice(5, 7)} → {end.slice(8)}/{end.slice(5, 7)}
        </p>
        <button type="button" className="btn-ghost" disabled={offset >= 0} onClick={() => setOffset(offset + 1)}>→</button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="card text-center"><p className="text-2xl font-extrabold">{data.sessions.length}</p><p className="text-xs text-white/60">Séances</p></div>
        <div className="card text-center"><p className="text-2xl font-extrabold">{Math.round(tonnage)}</p><p className="text-xs text-white/60">kg soulevés</p></div>
        <div className="card text-center"><p className="text-2xl font-extrabold">{minutes}</p><p className="text-xs text-white/60">minutes</p></div>
      </div>

      <div className="card space-y-3">
        <h3 className="flex items-center gap-2 font-bold"><Trophy size={18} className="text-pulse" />Records de la semaine</h3>
        {data.records.length === 0 ? (
          <p className="text-sm text-white/60">Aucun record cette semaine.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {data.records.map((r) => (
              <li key={r.id} className="flex justify-between rounded-xl bg-ink-800 px-3 py-2">
                <span>{getExercise(r.exerciseId)?.name ?? r.exerciseId}</span>
                <span className="text-pulse">{KIND[r.kind]} : {fmt(r.value)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card space-y-2">
        <h3 className="font-bold">Équilibre poussée / tirage</h3>
        <p className="text-sm">Poussée : {balance.push} séries · Tirage : {balance.pull} séries{balance.ratio !== null ? ` · ratio ${fmt(balance.ratio)}` : ''}</p>
        <p className="text-sm text-white/70">{balance.verdict}</p>
      </div>

      <div className="card space-y-3">
        <h3 className="font-bold">Volume par muscle (séries de travail)</h3>
        {MUSCLE_GROUPS.map((g) => {
          const z = zoneOf(volume[g], g);
          const l = LANDMARKS[g];
          return (
            <div key={g}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{MUSCLE_LABEL[g]}</span>
                <span style={{ color: ZONE_COLOR[z] }}>{fmt(volume[g])} · {ZONE_LABEL[z]}</span>
              </div>
              <div className="relative h-3 rounded-full bg-ink-700">
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, (volume[g] / maxScale) * 100)}%`, background: ZONE_COLOR[z] }} />
                {[l.mev, l.mav, l.mrv].map((m) => (
                  <span key={m} className="absolute top-0 h-3 w-0.5 bg-white/60" style={{ left: `${(m / maxScale) * 100}%` }} />
                ))}
              </div>
              <p className="mt-0.5 text-[11px] text-white/40">MEV {l.mev} · MAV {l.mav} · MRV {l.mrv}</p>
            </div>
          );
        })}
        <p className="text-xs text-white/50">Repères indicatifs : MEV = minimum efficace, MAV = zone optimale, MRV = maximum récupérable. Un muscle secondaire compte pour une demi-série.</p>
      </div>

      {data.sessions.length > 0 && (
        <div className="card space-y-2">
          <h3 className="font-bold">Carte de séance à partager</h3>
          {data.sessions.map((s) => (
            <button key={s.id} type="button" className="btn-ghost w-full justify-between" onClick={() => void makeCard(s.id)}>
              <span>{s.date.slice(8)}/{s.date.slice(5, 7)} · {s.dayKey.replace(/_/g, ' ')}</span>
              <ImageIcon size={18} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
