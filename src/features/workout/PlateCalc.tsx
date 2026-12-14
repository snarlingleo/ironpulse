import { useState } from 'react';
import { fmt } from '../../utils/feedback';
import { PLATE_COLOR, platesPerSide } from '../../utils/workoutMath';

export function PlateCalc({ target }: { target: number }) {
  const [bar, setBar] = useState<number>(20);
  const r = platesPerSide(target, bar);
  const counts = new Map<number, number>();
  for (const p of r.perSide) counts.set(p, (counts.get(p) ?? 0) + 1);
  let x = 64;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs text-white/60">
        Barre :
        {[20, 15, 10].map((b) => (
          <button
            key={b}
            type="button"
            onClick={() => setBar(b)}
            className={`rounded-full px-3 py-1.5 font-semibold ${bar === b ? 'bg-pulse text-ink-950' : 'bg-ink-700'}`}
          >
            {b} kg
          </button>
        ))}
      </div>
      <svg viewBox="0 0 220 90" className="h-auto w-full" role="img" aria-label="Barre chargée">
        <rect x={8} y={42} width={204} height={6} rx={3} fill="#9ca3af" />
        <rect x={54} y={35} width={8} height={20} rx={2} fill="#6b7280" />
        {r.perSide.map((p, i) => {
          const h = 26 + (p / 25) * 52;
          const w = 6 + (p / 25) * 6;
          const px = x;
          x += w + 1;
          return (
            <rect
              key={`${p}-${i}`}
              x={px} y={45 - h / 2} width={w} height={h} rx={2}
              fill={PLATE_COLOR[p] ?? '#9ca3af'} stroke="#0b0d10" strokeWidth={1}
            />
          );
        })}
      </svg>
      <p className="text-sm">
        <b>Chaque côté :</b>{' '}
        {counts.size === 0
          ? 'barre seule'
          : Array.from(counts).map(([p, n]) => `${n} × ${fmt(p)} kg`).join(' + ')}
      </p>
      {Math.abs(r.achieved - target) > 0.01 && (
        <p className="text-xs text-gene">Charge réellement atteinte : {fmt(r.achieved)} kg (la plus proche possible).</p>
      )}
    </div>
  );
}
