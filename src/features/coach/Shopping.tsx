import { useEffect, useMemo, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { RefreshCw } from 'lucide-react';
import { db } from '../../db/db';
import { buildShoppingList, mondayOf } from '../../utils/coachMath';
import { computeNutrition } from '../../utils/physiology';
import { todayISO } from '../../utils/date';
import type { ShoppingItem, UserProfile } from '../../types';

export function Shopping({ profile }: { profile: UserProfile }) {
  const week = mondayOf(todayISO());
  const items = useLiveQuery(() => db.shopping.where('week').equals(week).toArray(), [week]);
  const plan = useMemo(() => computeNutrition(profile), [profile]);
  const busy = useRef(false);

  useEffect(() => {
    if (items === undefined || items.length > 0 || busy.current) return;
    busy.current = true;
    void db.shopping
      .bulkPut(buildShoppingList(plan, profile.daysPerWeek, week))
      .finally(() => { busy.current = false; });
  }, [items, plan, profile.daysPerWeek, week]);

  const regenerate = async (): Promise<void> => {
    const kept = new Set((items ?? []).filter((i) => i.checked).map((i) => i.id));
    const fresh = buildShoppingList(plan, profile.daysPerWeek, week).map((i) => ({ ...i, checked: kept.has(i.id) }));
    await db.transaction('rw', db.shopping, async () => {
      await db.shopping.where('week').equals(week).delete();
      await db.shopping.bulkPut(fresh);
    });
  };

  if (items === undefined) return <p className="text-white/60">Chargement…</p>;

  const groups = new Map<string, ShoppingItem[]>();
  for (const i of items) groups.set(i.category, [...(groups.get(i.category) ?? []), i]);
  const done = items.filter((i) => i.checked).length;

  return (
    <div className="space-y-4">
      <div className="card space-y-2">
        <h2 className="font-bold">Courses de la semaine du {week.slice(8)}/{week.slice(5, 7)}</h2>
        <p className="text-sm text-white/70">
          Calculées d’après tes macros ({profile.daysPerWeek} jours ON, {7 - profile.daysPerWeek} jours OFF). Poids crus, arrondis à 50 g. Les glucides et protéines des autres aliments ne sont pas déduits.
        </p>
        <p className="text-sm text-pulse">{done} / {items.length} articles cochés</p>
        <button type="button" className="btn-ghost w-full" onClick={() => void regenerate()}>
          <RefreshCw size={18} />Recalculer d’après mon profil
        </button>
      </div>

      {Array.from(groups).map(([cat, list]) => (
        <div key={cat} className="card space-y-2">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-white/50">{cat}</h3>
          <ul className="space-y-2">
            {list.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  onClick={() => void db.shopping.update(i.id, { checked: !i.checked })}
                  className={`flex min-h-tap w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2 text-left ${
                    i.checked ? 'border-priority/40 bg-priority/10 text-white/50 line-through' : 'border-ink-600 bg-ink-800'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className={`flex h-6 w-6 items-center justify-center rounded-md border ${i.checked ? 'border-priority bg-priority text-ink-950' : 'border-ink-500'}`}>
                      {i.checked ? '✓' : ''}
                    </span>
                    {i.label}
                  </span>
                  <span className="font-semibold">{i.quantity}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
